import { describe, expect, it } from "vitest";
import { getPost, getPosts, toPlainText } from "../blog";

describe("blog", () => {
  it("lists posts sorted by order then date", () => {
    const posts = getPosts();
    expect(posts.length).toBeGreaterThanOrEqual(2);
    expect(posts[0].slug).toBe("hello-fifa-open-world-cup-simulator");
    expect(posts[1].slug).toBe("how-the-simulation-works");
    for (const post of posts) {
      expect(post.title.length).toBeGreaterThan(0);
      expect(post.tags.length).toBeGreaterThan(0);
      expect(post.html).toContain("<h1");
      expect(post.text.length).toBeGreaterThan(0);
    }
  });

  it("parses frontmatter fields", () => {
    const post = getPost("how-the-simulation-works");
    expect(post?.title).toBe("How the simulation works");
    expect(post?.author).toBe("hieudoan");
    expect(post?.date).toBe("2026-12-17");
    expect(post?.tags).toContain("engineering");
    expect(post?.description).toContain("frozen rankings");
  });

  it("adds heading ids and highlights fenced code", () => {
    const post = getPost("how-the-simulation-works");
    expect(post?.html).toMatch(/<h2 id="[a-z0-9-]+">/);
    expect(post?.html).toContain("language-ts");
    expect(post?.html).toContain("hljs");
  });

  it("renders markdown tables and links", () => {
    const post = getPost("hello-fifa-open-world-cup-simulator");
    expect(post?.html).toContain('<a href="/simulation/fifa/">');
  });

  it("rejects invalid slugs", () => {
    expect(getPost("../etc")).toBeUndefined();
    expect(getPost("Missing Post")).toBeUndefined();
    expect(getPost("does-not-exist")).toBeUndefined();
  });

  it("converts html to plain text", () => {
    expect(toPlainText("<p>Hello <b>world</b> &amp; friends</p>")).toBe(
      "Hello world & friends",
    );
    expect(toPlainText("<script>x()</script><p>Hi</p>")).toBe("Hi");
  });
});
