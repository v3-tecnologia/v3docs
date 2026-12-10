import type { ReactNode } from "react";
import Translate from "@docusaurus/Translate";
import { useHistory } from "@docusaurus/router";
import { usePluginData } from "@docusaurus/useGlobalData";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import styles from "./styles.module.css";

type BlogTag = { label: string; permalink: string };
type BlogTagsData = { blogPath?: string; tags: BlogTag[] };

export default function BlogTagFilter({
  selectedTag,
}: {
  selectedTag?: BlogTag;
}): ReactNode {
  const { blogPath, tags } = usePluginData("blog-tags-filter") as BlogTagsData;
  const {
    i18n: { currentLocale },
  } = useDocusaurusContext();
  const history = useHistory();

  if (!blogPath || tags.length === 0) {
    return null;
  }

  const options = [...tags];
  if (selectedTag && !options.some((tag) => tag.permalink === selectedTag.permalink)) {
    options.push(selectedTag);
  }
  options.sort((a, b) => a.label.localeCompare(b.label, currentLocale));

  return (
    <div className={styles.filter}>
      <label htmlFor="blog-topic-filter">
        <Translate id="blog.filter.label">Filtrar por tema</Translate>
      </label>
      <select
        id="blog-topic-filter"
        value={selectedTag?.permalink ?? blogPath}
        onChange={(event) => history.push(event.currentTarget.value)}
      >
        <option value={blogPath}>
          <Translate id="blog.filter.all">Todos os temas</Translate>
        </option>
        {options.map((tag) => (
          <option key={tag.permalink} value={tag.permalink}>
            {tag.label}
          </option>
        ))}
      </select>
    </div>
  );
}
