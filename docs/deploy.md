# Putting KaamSet live

One server runs everything with Docker: the database (PostgreSQL + PostGIS), the API, the website,
Caddy (HTTPS, renewed by itself) and nightly backups. Files live in Cloudflare R2. Email goes through any
SMTP service. The setup files are in `deploy/`.

```
visitor ──https──> Caddy ──/api/v1/*──> api (NestJS) ──> db (PostgreSQL)
                     └──── everything else ──> web (Next.js)
photos: R2 public bucket (photos.your-domain) · documents: private R2 bucket · backups: db → R2
```

## 1. Accounts you need

| What | Notes |
|---|---|
| **Server (VPS)** | Ubuntu 24.04, at least 2 GB RAM and 40 GB disk. Free: **Oracle Cloud Always Free** (see section 3a). Paid: Hostinger KVM 2, Hetzner, DigitalOcean or similar. Note its IP address. |
| **Domain** | For example `kaamset.pk` or `kaamset.com`. Easiest when its DNS is on Cloudflare (free). |
| **Cloudflare R2** | Three buckets: `kaamset-photos`, `kaamset-private`, `kaamset-backups`. Then an R2 API token with *Object Read & Write* on those buckets. Note the Account ID, Access Key ID and Secret Access Key. |
| **Email service (SMTP)** | Brevo (300 emails a day free) or any SMTP service. Add your domain there and put the DNS records it gives (SPF, DKIM) in your DNS, so emails do not land in spam. Note the SMTP login and key. |
| **Sentry** (optional) | A free Node.js project. Note its DSN. |

## 2. DNS

In your domain's DNS:

- `A` record `@` → the server's IP
- `A` record `www` → the server's IP
- On Cloudflare, keep these two **DNS only** (grey cloud), so Caddy can get the HTTPS certificate.
- R2 → `kaamset-photos` → Settings → **Custom domain**: `photos.your-domain`. Cloudflare adds that record by itself.
  Leave `kaamset-private` and `kaamset-backups` without public access.

## 3a. Oracle Cloud free server (skip on any other VPS)

1. Sign up at cloud.oracle.com. Pick the **home region** carefully, it cannot change later: Mumbai, Hyderabad or Singapore.
   The card is only checked; nothing is charged inside the free limits.
2. Billing → **Upgrade to Pay As You Go**. Still free inside the limits, but Oracle then never takes back a
   quiet server. Optionally add a budget alert of $1 so you hear if anything ever costs money.
3. Compute → Instances → **Create instance**:
   - Image: **Canonical Ubuntu 24.04** (not "Minimal").
   - Shape: Ampere → **VM.Standard.A1.Flex**, **4 OCPU, 24 GB** memory (all free).
   - Networking: create a new VCN with a public subnet, **assign a public IPv4 address**.
   - SSH keys: download the private key and keep it safe. Boot volume: 100–200 GB (200 GB is free in total).
   - "Out of capacity"? Try another availability domain, or again a few hours later.
4. Networking → Reserved public IPs: reserve the instance's IP, so it never changes.
5. Open the ports in Oracle's firewall: the instance's subnet → Security List → **Add ingress rules**,
   source `0.0.0.0/0`: TCP **80**, TCP **443**, UDP **443**.
6. Sign in: `ssh -i your-key.key ubuntu@SERVER_IP`, then `sudo -i`. Oracle's Ubuntu also blocks ports inside
   the server, so open them there too, before section 3:

   ```sh
   iptables -I INPUT 6 -p tcp -m multiport --dports 80,443 -j ACCEPT
   iptables -I INPUT 6 -p udp --dport 443 -j ACCEPT
   netfilter-persistent save
   ```

   In section 3 skip the `ufw` line: Oracle's own rules already do that job.

The server is ARM. Everything here runs on ARM as it is; the images are built on the server itself.

## 3. Prepare the server

Sign in with SSH, then:

```sh
curl -fsSL https://get.docker.com | sh
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
mkdir -p /opt/kaamset
```

## 4. Copy the code

On your computer (PowerShell, in `D:\Market Place`):

```powershell
tar --exclude=node_modules --exclude=.next --exclude=dist --exclude=.env --exclude=storage --exclude=src/generated -czf kaamset.tgz api web deploy
scp kaamset.tgz root@SERVER_IP:/opt/kaamset/
```

On the server:

```sh
cd /opt/kaamset && tar -xzf kaamset.tgz && rm kaamset.tgz
```

(Later this can come from a private Git repository instead.)

## 5. Fill in the settings

```sh
cd /opt/kaamset/deploy
cp .env.example .env
nano .env          # fill in every value; DB_PASSWORD from: openssl rand -hex 24
chmod 600 .env
```

`.env` holds the passwords and keys: it stays on the server only.

## 6. Start

```sh
docker compose up -d --build
docker compose ps            # all five services should be "running"
docker compose logs -f api   # look for "Nest application successfully started"
```

The API brings the database up to date (migrations) every time it starts.

## 7. First-time data and the owner account

```sh
docker compose exec api npm run setup:live -- --name "Your Full Name" --email you@your-domain
```

It adds the places, categories and settings, and makes you the owner of the admin portal. No password is
printed: open `https://your-domain/admin/forgot-password`, enter your email, and set your password with the
emailed code. This also proves email works. Add the rest of the team from Admin → Settings.

Before opening the site to the public: put the real phone, WhatsApp, email and office address in
Admin → Settings (they still show sample values).

## 8. Updating the site

Copy the new code as in step 4 (the `.env` file is not touched), then:

```sh
cd /opt/kaamset/deploy && docker compose up -d --build
```

## 9. Backups

- Every night at 3 AM (Pakistan time), and whenever the server starts, the database is saved to the
  `backups` volume and copied to the `kaamset-backups` R2 bucket. 14 days stay on the server (`BACKUP_KEEP_DAYS`).
- Photos and documents are in R2, which keeps its own copies.
- See the backups: `docker compose exec backup ls -lh /backups`
- **Restore** (replaces the current data; stop the API first):

```sh
docker compose stop api
docker compose exec backup sh -c 'pg_restore --clean --if-exists --no-owner -d kaamset /backups/kaamset-YYYY-MM-DD-HHMM.dump'
docker compose start api
```

Try a restore once on a spare machine, so you know it works before you need it.

## 10. When something goes wrong

| Look at | Command |
|---|---|
| API errors | `docker compose logs --tail 200 api` (and Sentry, if the DSN is set) |
| Website | `docker compose logs --tail 200 web` |
| HTTPS certificate | `docker compose logs caddy` (DNS must point at the server, ports 80 and 443 open) |
| Restart one part | `docker compose restart api` |

The API refuses to start when a needed setting is missing (database, R2 keys, `SMTP_URL`): its log names it.
