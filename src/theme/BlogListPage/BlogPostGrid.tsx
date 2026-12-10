import type { ReactNode } from "react";
import Link from "@docusaurus/Link";
import Translate from "@docusaurus/Translate";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { useDateTimeFormat } from "@docusaurus/theme-common/internal";
import type { PropBlogPostContent } from "@docusaurus/plugin-content-blog";
import styles from "./styles.module.css";

function BlogCard({ content }: { content: PropBlogPostContent }): ReactNode {
  const { metadata, assets, frontMatter } = content;
  const imagePath = assets.image ?? frontMatter.image;
  const image = useBaseUrl(imagePath ?? "");
  const dateFormat = useDateTimeFormat({
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <article className={styles.card}>
      <Link to={metadata.permalink} className={styles.cardLink}>
        {imagePath ? (
          <img className={styles.image} src={image} alt="" loading="lazy" />
        ) : (
          <div className={styles.placeholder} aria-hidden="true">
            <span>V3</span>
            <span>Blog</span>
          </div>
        )}
        <div className={styles.cardBody}>
          <time className={styles.date} dateTime={metadata.date}>
            {dateFormat.format(new Date(metadata.date))}
          </time>
          <h2 className={styles.title}>{metadata.title}</h2>
          {metadata.description && (
            <p className={styles.description}>{metadata.description}</p>
          )}
          <span className={styles.readMore}>
            <Translate id="blog.grid.readMore">Ler artigo</Translate>
            <span aria-hidden="true"> →</span>
          </span>
        </div>
      </Link>
    </article>
  );
}

export default function BlogPostGrid({
  items,
}: {
  items: readonly { content: PropBlogPostContent }[];
}): ReactNode {
  return (
    <div className={styles.grid}>
      {items.map(({ content }) => (
        <BlogCard key={content.metadata.permalink} content={content} />
      ))}
    </div>
  );
}
