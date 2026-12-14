#!/usr/bin/env bash
# Comandos que Render ejecuta en cada publicación (git push)
set -o errexit

pip install --upgrade pip
pip install -r requirements.txt

python manage.py collectstatic --noinput
python manage.py migrate --noinput
