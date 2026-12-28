# Daily database backups, kept on the server and copied to a private R2 bucket.
FROM alpine:3.22
RUN apk add --no-cache postgresql17-client rclone tzdata
ENV TZ=Asia/Karachi
COPY backup.sh /usr/local/bin/backup.sh
RUN chmod +x /usr/local/bin/backup.sh
CMD ["/usr/local/bin/backup.sh"]
