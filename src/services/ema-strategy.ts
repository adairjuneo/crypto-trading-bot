export class EMA {
  private alpha: number;
  private _value: number | null = null;

  constructor(period: number) {
    this.alpha = 2 / (period + 1);
  }

  next(price: number): number {
    if (this._value === null) {
      this._value = price;
    } else {
      this._value = this.alpha * price + (1 - this.alpha) * this._value;
    }
    return this._value;
  }

  get value(): number | null {
    return this._value;
  }
}
