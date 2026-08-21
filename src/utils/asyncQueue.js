export class AsyncQueue {
  constructor({
    concurrency = 3,
    maxSize = 100
  }) {
    this.concurrency = concurrency;
    this.maxSize = maxSize;

    this.running = 0;
    this.queue = [];
  }

  add(task) {
    return new Promise((resolve, reject) => {
      if (
        this.queue.length >=
        this.maxSize
      ) {
        const error = new Error("AI request queue is full");
        error.statusCode = 503;
        error.code = "AI_QUEUE_FULL";
        reject(error);

        return;
      }

      this.queue.push({
        task,
        resolve,
        reject
      });

      this.process();
    });
  }

  process() {
    while (
      this.running <
        this.concurrency &&
      this.queue.length > 0
    ) {
      const item = this.queue.shift();

      this.running++;

      Promise.resolve()
        .then(item.task)
        .then(item.resolve)
        .catch(item.reject)
        .finally(() => {
          this.running--;

          this.process();
        });
    }
  }

  get size() {
    return this.queue.length;
  }

  get active() {
    return this.running;
  }
}