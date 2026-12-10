const assert = require("node:assert/strict");
const { test } = require("node:test");
const createPlugin = require("./blog-tags-filter");

test("publishes new listed tags using the blog's localized paths", () => {
  const blog = {
    blogListPaginated: [{ metadata: { permalink: "/en/blog" } }],
    blogTags: {
      existing: { label: "Existing", permalink: "/en/blog/tags/existing" },
      new: { label: "New topic", permalink: "/en/blog/tags/new" },
      hidden: { label: "Hidden", permalink: "/en/blog/tags/hidden", unlisted: true },
    },
  };
  let data;
  createPlugin().allContentLoaded({
    allContent: { "docusaurus-plugin-content-blog": { default: blog } },
    actions: { setGlobalData: (value) => { data = value; } },
  });

  assert.deepEqual(data, {
    blogPath: "/en/blog",
    tags: [
      { label: "Existing", permalink: "/en/blog/tags/existing" },
      { label: "New topic", permalink: "/en/blog/tags/new" },
    ],
  });
});

test("reports missing blog data rather than producing a broken filter", () => {
  assert.throws(
    () => createPlugin().allContentLoaded({ allContent: {}, actions: {} }),
    /default blog content/,
  );
});
