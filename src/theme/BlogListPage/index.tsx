import type { ReactNode } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Translate from "@docusaurus/Translate";
import useBaseUrl from "@docusaurus/useBaseUrl";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import {
  HtmlClassNameProvider,
  PageMetadata,
  ThemeClassNames,
} from "@docusaurus/theme-common";
import { useDateTimeFormat } from "@docusaurus/theme-common/internal";
import type { PropBlogPostContent } from "@docusaurus/plugin-content-blog";
import BlogLayout from "@theme/BlogLayout";
import BlogListPaginator from "@theme/BlogListPaginator";
import BlogListPageStructuredData from "@theme/BlogListPage/StructuredData";
import SearchMetadata from "@theme/SearchMetadata";
import type { Props } from "@theme/BlogListPage";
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

export default function BlogListPage(props: Props): ReactNode {
  const { metadata, items, sidebar } = props;
  const {
    siteConfig: { title: siteTitle },
  } = useDocusaurusContext();
  const title = metadata.permalink === "/" ? siteTitle : metadata.blogTitle;

  return (
    <HtmlClassNameProvider
      className={clsx(
        ThemeClassNames.wrapper.blogPages,
        ThemeClassNames.page.blogListPage,
      )}
    >
      <PageMetadata title={title} description={metadata.blogDescription} />
      <SearchMetadata tag="blog_posts_list" />
      <BlogListPageStructuredData {...props} />
      <BlogLayout sidebar={sidebar}>
        <header className={styles.heading}>
          <h1>{metadata.blogTitle}</h1>
          <p>
            <Translate id="blog.grid.intro">
              Conhecimento, tecnologia e novidades do universo V3.
            </Translate>
          </p>
        </header>
        <div className={styles.grid}>
          {items.map(({ content }) => (
            <BlogCard key={content.metadata.permalink} content={content} />
          ))}
        </div>
        <BlogListPaginator metadata={metadata} />
      </BlogLayout>
    </HtmlClassNameProvider>
  );
}
