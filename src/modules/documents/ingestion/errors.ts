export class DocumentParseError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = "DocumentParseError"
  }
}

export class DocumentIngestionError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = "DocumentIngestionError"
  }
}
