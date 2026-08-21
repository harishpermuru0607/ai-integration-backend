export class LLMProvider {
  async generateChatResponse(_messages) {
    throw new Error(
      "generateChatResponse() must be implemented"
    );
  }

  async *streamChatResponse(_messages, _options = {}) {
    throw new Error(
      "streamChatResponse() must be implemented"
    );
  }

  async summarize(_text) {
    throw new Error(
      "summarize() must be implemented"
    );
  }
}