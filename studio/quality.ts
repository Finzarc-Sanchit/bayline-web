export class Resolution {
  private limit = 0;
  private ratio = 1;
  private slow = 0;
  private fast = 0;

  sample(cap: number, milliseconds: number) {
    if (cap !== this.limit) {
      this.limit = this.ratio = cap;
      this.slow = this.fast = 0;
    }
    if (milliseconds <= 0 || milliseconds > 150) return this.ratio;
    this.slow = Math.max(0, this.slow + (milliseconds > 24 ? 2 : -1));
    this.fast = milliseconds < 19 ? this.fast + 1 : 0;
    if (this.slow >= 40 || this.fast >= 240) {
      const change = this.slow >= 40 ? -0.25 : 0.25;
      this.ratio = Math.min(cap, Math.max(0.75, this.ratio + change));
      this.fast = this.slow = 0;
    }
    return this.ratio;
  }
}
