import { describe, expect, expectTypeOf, it } from "vitest";

import { err, isErr, isOk, ok } from "./shared";
import type { Result, ResultErr, ResultOk } from "./types";

describe("shared", () => {
  describe("ok", () => {
    it("should create a successful result with value", () => {
      expect(ok(42)).toEqual([null, 42]);
    });

    it("should create a successful result with undefined when no value provided", () => {
      const result = ok();

      expect(result).toEqual([null, undefined]);
      expect(result[1]).toBe(undefined);
      expectTypeOf(result).toEqualTypeOf<ResultOk<undefined>>();
    });

    it("should pass through an explicit undefined", () => {
      const result = ok(undefined);

      expect(result).toEqual([null, undefined]);
      expect(result[1]).toBe(undefined);
      expectTypeOf(result).toEqualTypeOf<ResultOk<undefined>>();
    });

    it("should create a successful result with provided null", () => {
      const result = ok(null);

      expect(result).toEqual([null, null]);
      expect(result[1]).toBe(null);
      expectTypeOf(result).toEqualTypeOf<ResultOk<null>>();
    });

    it("should pass through other falsy values", () => {
      expect(ok(0)).toEqual([null, 0]);
      expect(ok("")).toEqual([null, ""]);
      expect(ok(false)).toEqual([null, false]);
      expect(ok(NaN)[1]).toBeNaN();
    });
  });

  describe("err", () => {
    it("should create an error result with error", () => {
      const error = new Error("test error");
      expect(err(error)).toEqual([error, null]);
    });

    it("should create an error result with default Error when no error provided", () => {
      const result = err();

      expect(result).toEqual([expect.any(Error), null]);
      expectTypeOf(result).toEqualTypeOf<ResultErr<Error>>();
    });

    it("should reject nullish errors", () => {
      // @ts-expect-error null means "no error"
      expect(err(null)).toEqual([expect.any(Error), null]);
      // @ts-expect-error undefined means "no error was passed"
      expect(err(undefined)).toEqual([expect.any(Error), null]);

      const maybeNull: Error | null = null;
      // @ts-expect-error a possibly null error is not a valid error
      expect(err(maybeNull)).toEqual([expect.any(Error), null]);

      const maybeUndefined: Error | undefined = undefined;
      // @ts-expect-error a possibly undefined error is not a valid error
      expect(err(maybeUndefined)).toEqual([expect.any(Error), null]);
    });

    it("should pass through falsy errors that are not nullish", () => {
      expect(err(0)).toEqual([0, null]);
      expect(err("")).toEqual(["", null]);
      expect(err(false)).toEqual([false, null]);
      expect(err(0n)).toEqual([0n, null]);
      expect(err(NaN)[0]).toBeNaN();
    });

    it("should accept errors of any type", () => {
      expect(err("boom")).toEqual(["boom", null]);
      expect(err(404)).toEqual([404, null]);
      expect(err({ code: "DB" })).toEqual([{ code: "DB" }, null]);
    });
  });

  describe("isOk and isErr", () => {
    it("should tell ok results from error results", () => {
      expect(isOk(ok(42))).toBe(true);
      expect(isErr(ok(42))).toBe(false);
      expect(isOk(err("boom"))).toBe(false);
      expect(isErr(err("boom"))).toBe(true);
    });

    it("should treat an ok result holding null as ok", () => {
      expect(isOk(ok(null))).toBe(true);
      expect(isErr(ok(null))).toBe(false);
    });

    it("should treat falsy errors as errors", () => {
      for (const error of [0, "", false, 0n, NaN]) {
        expect(isErr(err(error))).toBe(true);
        expect(isOk(err(error))).toBe(false);
      }
    });

    it("should narrow the result without destructuring it", () => {
      const result = ok(42) as Result<number, Error>;

      if (isOk(result)) {
        expectTypeOf(result).toEqualTypeOf<ResultOk<number>>();
        expectTypeOf(result[1]).toEqualTypeOf<number>();
      } else {
        expectTypeOf(result).toEqualTypeOf<ResultErr<Error>>();
      }

      if (isErr(result)) {
        expectTypeOf(result).toEqualTypeOf<ResultErr<Error>>();
        expectTypeOf(result[0]).toEqualTypeOf<Error>();
      } else {
        expectTypeOf(result).toEqualTypeOf<ResultOk<number>>();
      }
    });

    it("should keep the result type when returned as is", () => {
      function passThrough(): Result<number, string> {
        const result = ok(42) as Result<number, string>;
        if (isErr(result)) {
          return result;
        }
        return result;
      }

      expectTypeOf(passThrough()).toEqualTypeOf<Result<number, string>>();
      expect(passThrough()).toEqual([null, 42]);
    });
  });
});
