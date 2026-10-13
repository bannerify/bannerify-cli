import { describe, expect, it } from "bun:test"
import { unreachableMessage } from "../src/lib/errors"

describe("unreachableMessage", () => {
  it("names the base URL and the cause of a failed fetch", () => {
    const error = new TypeError("fetch failed", {
      cause: new Error("getaddrinfo ENOTFOUND api.example.test"),
    })

    expect(unreachableMessage("https://api.example.test/v1", error)).toBe(
      "Could not reach https://api.example.test/v1: getaddrinfo ENOTFOUND api.example.test",
    )
  })

  it("uses the code of a cause that has no message", () => {
    const cause = Object.assign(new Error(""), { code: "ECONNREFUSED" })
    const error = new TypeError("fetch failed", { cause })

    expect(unreachableMessage("http://127.0.0.1:1/v1", error)).toBe(
      "Could not reach http://127.0.0.1:1/v1: ECONNREFUSED",
    )
  })

  it("uses the error message when there is no cause", () => {
    expect(unreachableMessage("http://127.0.0.1:1/v1", new Error("socket hang up"))).toBe(
      "Could not reach http://127.0.0.1:1/v1: socket hang up",
    )
  })

  it("accepts a thrown value that is not an Error", () => {
    expect(unreachableMessage("http://127.0.0.1:1/v1", "boom")).toBe(
      "Could not reach http://127.0.0.1:1/v1: boom",
    )
  })
})
