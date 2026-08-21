export class TokenBucket {
  constructor({
    capacity,
    refillRate
  }) {
    if (!Number.isFinite(capacity) || capacity <= 0) {
      throw new Error("Token bucket capacity must be greater than zero");
    }

    if (!Number.isFinite(refillRate) || refillRate <= 0) {
      throw new Error("Token bucket refill rate must be greater than zero");
    }

    this.capacity = capacity;
    this.tokens = capacity;
    this.refillRate = refillRate;

    this.lastRefill = Date.now();
  }

  refill() {
    const now = Date.now();

    const elapsedSeconds =
      (now - this.lastRefill) / 1000;

    this.tokens = Math.min(
      this.capacity,
      this.tokens +
        elapsedSeconds *
          this.refillRate
    );

    this.lastRefill = now;
  }

  tryConsume(tokens = 1) {
    this.refill();

    if (this.tokens < tokens) {
      return false;
    }

    this.tokens -= tokens;

    return true;
  }

  async waitForToken(tokens = 1) {
    while (!this.tryConsume(tokens)) {
      const tokensNeeded =
        tokens - this.tokens;

      const seconds =
        tokensNeeded / this.refillRate;

      const waitMs =
        Math.max(seconds * 1000, 50);

      await new Promise((resolve) =>
        setTimeout(resolve, waitMs)
      );
    }
  }
}