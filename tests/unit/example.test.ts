import { describe, it, expect } from "vitest";

/**
 * Example unit test demonstrating:
 * 1. Basic test structure
 * 2. Multiple test cases
 * 3. Assertions
 */
describe("Example Unit Tests", () => {
  describe("Array operations", () => {
    it("should filter array elements", () => {
      const numbers = [1, 2, 3, 4, 5];
      const evens = numbers.filter((n) => n % 2 === 0);
      expect(evens).toEqual([2, 4]);
    });

    it("should map array elements", () => {
      const numbers = [1, 2, 3];
      const doubled = numbers.map((n) => n * 2);
      expect(doubled).toEqual([2, 4, 6]);
    });
  });

  describe("Object operations", () => {
    it("should create and access object properties", () => {
      const user = { name: "John", age: 30 };
      expect(user.name).toBe("John");
      expect(user.age).toBe(30);
    });

    it("should spread objects correctly", () => {
      const base = { a: 1, b: 2 };
      const extended = { ...base, c: 3 };
      expect(extended).toEqual({ a: 1, b: 2, c: 3 });
    });
  });
});
