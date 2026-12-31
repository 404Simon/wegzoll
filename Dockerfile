FROM gcr.io/distroless/base-debian13
COPY wegzoll /wegzoll
COPY --chown=1000:1000 data /data
ENV DATABASE_FILE=/data/wegzoll.db
USER 1000:1000
VOLUME /data
EXPOSE 4400
CMD ["/wegzoll"]
