# Production Deploy Guide

Huong dan nay ap dung cho project hien tai voi:

- Frontend: React build chay bang Nginx container
- Backend: Express + Prisma chay trong Docker
- Database: PostgreSQL chay trong Docker
- API route: frontend Nginx proxy `/api` sang backend noi bo `backend:4000`

## 1. Chuan Bi Server

Gia su server production co:

```text
Public IP: 203.0.113.10
Domain: app.example.com
```

Tro DNS:

```text
A record: app.example.com -> 203.0.113.10
```

Cai Docker Engine va Docker Compose plugin tren server theo tai lieu chinh thuc cua Docker:

```text
https://docs.docker.com/engine/install/
```

## 2. Copy Project Len Server

Tren server:

```bash
git clone <your-repo-url>
cd Docker-connect
```

Hoac upload source code bang GitHub, GitLab, SCP, hoac cong cu deploy cua ban.

## 3. Config `backend/.env.product`

File production nen co dang:

```env
POSTGRES_DB=mrp_product
POSTGRES_USER=mrp_product_user
POSTGRES_PASSWORD=your_strong_real_password

DATABASE_URL="postgresql://mrp_product_user:your_strong_real_password@db:5432/mrp_product?schema=public"
PORT=4000
FRONTEND_ORIGIN="https://app.example.com"
```

Luu y:

- Giu `@db:5432` trong `DATABASE_URL`, vi backend chay trong Docker network.
- Khong dung `localhost` trong `DATABASE_URL` cua backend container.
- Doi `your_strong_real_password` thanh password production that.
- Doi `FRONTEND_ORIGIN` thanh domain production that.

## 4. Config `docker-compose.product.yml`

Production khong nen expose database ra internet.

Service `db` nen co dang:

```yaml
services:
  db:
    image: postgres:16-alpine
    restart: always
    env_file:
      - ./backend/.env.product
    volumes:
      - postgres_data_product:/var/lib/postgresql/data
```

Neu dang co port mapping database nhu sau thi nen xoa:

```yaml
ports:
  - "5434:5432"
```

Ly do: neu expose PostgreSQL ra public internet, nguoi ngoai co the thu brute-force user/password.

Frontend co the expose port `80`:

```yaml
frontend:
  build:
    context: ./frontend
  restart: always
  depends_on:
    - backend
  ports:
    - "80:80"
```

Backend va database chi can nam trong Docker network noi bo.

## 5. Mo Firewall

Tren server, chi nen mo SSH va web ports:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Khong mo cac port nay ra internet:

```text
5432
5434
4000
```

## 6. Start Production

Kiem tra config:

```bash
docker compose -f docker-compose.product.yml config
```

Start production:

```bash
docker compose -f docker-compose.product.yml up --build -d
```

Kiem tra container:

```bash
docker compose -f docker-compose.product.yml ps
```

Xem log backend:

```bash
docker compose -f docker-compose.product.yml logs -f backend
```

Backend Dockerfile hien tai da co lenh:

```bash
npx prisma migrate deploy && node dist/server.js
```

Vi vay Prisma migration se tu chay khi backend container start.

## 7. Production URL

Nguoi dung truy cap:

```text
http://app.example.com
```

API health check:

```text
http://app.example.com/api/health
```

Frontend Nginx hien tai proxy API:

```nginx
location /api/ {
  proxy_pass http://backend:4000/api/;
}
```

## 8. Them HTTPS

Production that nen dung HTTPS.

Co 2 cach pho bien:

1. Dung Cloudflare proxy SSL truoc domain.
2. Dung Nginx hoac Caddy reverse proxy tren server va cap SSL bang Let's Encrypt.

Neu dung reverse proxy o host, co the doi frontend port thanh noi bo:

```yaml
ports:
  - "127.0.0.1:8080:80"
```

Sau do reverse proxy:

```text
https://app.example.com -> 127.0.0.1:8080
```

## 9. Connect Database De Admin

Khuyen nghi khong public database ra internet.

Dung SSH vao server roi chay:

```bash
docker exec -it docker-connect-product-db-1 psql -U mrp_product_user -d mrp_product
```

Neu bat buoc dung DBeaver hoac pgAdmin tu may ca nhan, nen dung SSH tunnel hoac VPN thay vi expose port PostgreSQL public.

Backend production van dung connection string noi bo:

```text
postgresql://mrp_product_user:your_strong_real_password@db:5432/mrp_product?schema=public
```

## 10. Update Deploy Sau Nay

Moi lan deploy version moi:

```bash
git pull
docker compose -f docker-compose.product.yml up --build -d
docker compose -f docker-compose.product.yml logs -f backend
```

## 11. Backup Database

Backup thu cong:

```bash
docker exec docker-connect-product-db-1 pg_dump -U mrp_product_user -d mrp_product > backup_mrp_product.sql
```

Nen setup backup dinh ky bang cron, CI/CD job, hoac backup service cua nha cung cap server.

## Tom Tat

- User truy cap app qua domain hoac public IP cua server.
- Frontend container public port `80` hoac duoc reverse proxy qua HTTPS.
- Backend khong can public port ra internet.
- PostgreSQL khong nen public port ra internet.
- Backend connect DB bang `db:5432`.
- Tool admin database nen connect qua SSH tunnel hoac chay `psql` ben trong server.
