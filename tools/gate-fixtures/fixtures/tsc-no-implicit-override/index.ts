class Base {
  greet(): string {
    return "base";
  }
}

class Child extends Base {
  greet(): string {
    return "child";
  }
}

export const child = new Child();
