function sleep(ms) {
  return new Promise((resolve) =>
    setTimeout(resolve, ms)
  );
}

function isRetryable(error) {
  const status = error?.status;

  if (!status) {
    return true;
  }

  return (
    status === 408 ||
    status === 409 ||
    status === 429 ||
    status >= 500
  );
}

export async function withRetry(
  operation,
  {
    maxRetries = 3,
    initialDelayMs = 500
  } = {}
) {
  let lastError;

  for (
    let attempt = 0;
    attempt <= maxRetries;
    attempt++
  ) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      const isLastAttempt =
        attempt === maxRetries;

      if (
        isLastAttempt ||
        !isRetryable(error)
      ) {
        throw error;
      }

      const exponentialDelay =
        initialDelayMs *
        Math.pow(2, attempt);

      const jitter =
        Math.random() * 200;

      const delay =
        exponentialDelay + jitter;

      console.warn(
        `LLM request failed. Retrying in ${Math.round(
          delay
        )}ms...`
      );

      await sleep(delay);
    }
  }

  throw lastError;
}