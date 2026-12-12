#!/bin/bash
# Runs once, when the MySQL data volume is first created.
# Creates an isolated integration-test database and a shadow database used by
# `prisma migrate dev`, and grants the application user access to them only.
set -euo pipefail

mysql -uroot -p"${MYSQL_ROOT_PASSWORD}" <<SQL
CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}_test\`;
CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}_shadow\`;
GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}_test\`.* TO '${MYSQL_USER}'@'%';
GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}_shadow\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
