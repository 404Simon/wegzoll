deploy host:
    ssh {{ quote(host) }} 'cd ~/deployments/wegzoll && docker compose pull && docker compose up -d'
