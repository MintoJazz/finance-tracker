# Hospedar o FinanceTracker no PC

O GitHub Actions gera as imagens a cada mudança na `master`. O PC só baixa e roda. O acesso é pelo Tailscale: nenhuma porta do PC abre para a internet nem para a rede da casa.

## Primeira vez

1. Instale o Docker (CachyOS) e entre de novo na sessão:

   ```bash
   sudo pacman -S --needed docker docker-compose
   sudo systemctl enable --now docker
   sudo usermod -aG docker $USER
   ```

2. Baixe os arquivos desta pasta:

   ```bash
   mkdir -p ~/finance-tracker && cd ~/finance-tracker
   curl -fsSLO https://raw.githubusercontent.com/MintoJazz/finance-tracker/master/deploy/docker-compose.yml
   curl -fsSL https://raw.githubusercontent.com/MintoJazz/finance-tracker/master/deploy/.env.example -o .env
   chmod 600 .env
   ```

3. Abra o app e as fotos no Tailscale. Na primeira vez, o comando mostra um link para ligar o HTTPS da sua rede:

   ```bash
   sudo tailscale serve --bg 3000
   sudo tailscale serve --bg --https=8443 9000
   tailscale serve status
   ```

4. Preencha o `.env`. O `S3_PUBLIC_ENDPOINT` é o endereço com `:8443` que o último comando mostrou, sem barra no fim.

5. Suba:

   ```bash
   docker compose up -d
   docker compose ps -a
   ```

   `migrate` e `bucket` terminam com `Exited (0)`; os outros ficam `Up`. O app abre no endereço `https://….ts.net` do passo 3.

Se o `docker compose up` disser `denied` ao baixar a imagem, os pacotes do GitHub estão privados: abra cada um em <https://github.com/MintoJazz?tab=packages> e mude a visibilidade para pública. Eles não têm segredos.

## Atualizar

```bash
cd ~/finance-tracker && docker compose pull && docker compose up -d
```

As migrações rodam antes de o app novo subir. O `docker-compose.yml` não se atualiza sozinho: quando ele mudar na `master`, repita o `curl` dele.

## Backup

O serviço `backup` grava uma cópia do banco por dia em `backups/` e guarda 14 dias. Ela fica no mesmo disco: copie a pasta para outro lugar de vez em quando. As fotos de perfil ficam fora dessa cópia.

Para restaurar uma cópia, o que apaga o que há no banco:

```bash
docker compose stop app
docker compose exec -T db pg_restore -U finance -d finance --clean --if-exists < backups/ARQUIVO.dump
docker compose start app
```
