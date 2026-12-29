# Système de recommandation de Louis (reco/flowshopper_IA), lancé par docker compose (issue #1).
# Contexte de build : reco/flowshopper_IA. Le code de Louis n'est pas modifié.
FROM python:3.12-slim

RUN pip install --no-cache-dir uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PROJECT_ENVIRONMENT=/opt/venv PATH="/opt/venv/bin:$PATH"

WORKDIR /app/reco
# Dépendances d'abord (versions figées par uv.lock), puis le code : un changement de code ne réinstalle rien
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY . .

# paths.py remonte les dossiers jusqu'au premier « data » : les CSV sont montés dans /app/data
EXPOSE 8000
CMD ["uvicorn", "src.api.api:app", "--host", "0.0.0.0", "--port", "8000"]
