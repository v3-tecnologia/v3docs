module.exports = function blogTagsFilterPlugin() {
  return {
    name: "blog-tags-filter",
    allContentLoaded({ allContent, actions }) {
      const blog = allContent["docusaurus-plugin-content-blog"]?.default;
      if (!blog) {
        throw new Error("The default blog content is required for the topic filter.");
      }

      const tags = Object.values(blog.blogTags)
        .filter((tag) => !tag.unlisted)
        .map(({ label, permalink }) => ({ label, permalink }));
      const blogPath = blog.blogListPaginated[0]?.metadata.permalink;
      if (tags.length > 0 && !blogPath) {
        throw new Error("The blog topic filter requires a blog list page.");
      }

      actions.setGlobalData({ blogPath, tags });
    },
  };
};
