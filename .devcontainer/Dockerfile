# PHP 8.2 with the MySQL driver Bitsy needs.
# (No apt-get here: the base image's package lists can fail to update, which stops the whole codespace.)
FROM mcr.microsoft.com/devcontainers/php:1-8.2-bookworm

RUN docker-php-ext-install pdo_mysql
