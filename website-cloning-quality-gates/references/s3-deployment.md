# 多AI面板S3部署参考

## S3服务器配置

- 服务器地址: 85.133.250.183
- SSH端口: 22022
- 用户名: root
- Docker Compose文件: /root/multiai/docker-compose.multiai.yml
- 前端容器名: multiai-multiai_frontend-1
- 前端端口映射: 0.0.0.0:3003 -> container:3000
- 后端API: http://multiai-multiai_api-1:8000

## 构建与部署命令

Compose service name is `multiai_frontend` (with underscore), NOT `frontend` — using the wrong name silently no-ops or errors.

Sync local code changes to S3 first (S1 is where edits happen, S3 is where it deploys):

```bash
rsync -az --delete -e "ssh -p 22022" \
  --exclude node_modules --exclude .next --exclude .git \
  /root/multiai/frontend/ root@85.133.250.183:/root/multiai/frontend/

ssh -p 22022 root@85.133.250.183 "cd /root/multiai && \
  DOCKER_BUILDKIT=0 docker compose -f docker-compose.multiai.yml build multiai_frontend && \
  DOCKER_BUILDKIT=0 docker compose -f docker-compose.multiai.yml up -d multiai_frontend"
```

Run `npm run build` locally first as a fast fail-fast gate before syncing — don't ship a broken build to S3 and discover it during the remote Docker build. The remote build itself takes several minutes (multi-stage Dockerfile); run it in background and poll/wait rather than blocking foreground.

## 验证命令

```bash
ss -ltnp | grep :3003
curl -sS http://127.0.0.1:3003/
curl -sS http://85.133.250.183:3003/
docker logs --tail 50 multiai-multiai_frontend-1
```

## UFW防火墙规则

项目需要允许3003端口:
```bash
ufw allow 3003/tcp comment 'MultiAI frontend'
```
