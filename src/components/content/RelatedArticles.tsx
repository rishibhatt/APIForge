import Link from "next/link";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import { getKnowledgeItemBySlug } from "@/content/registry";
import type { ContentType } from "@/content/types";
import { TYPE_PATHS } from "./labels";
import styles from "./content.module.css";

export interface RelatedItem {
  href: string;
  title: string;
  tag: string;
}

const TAG_LABELS: Record<ContentType, string> = {
  guide: "Guide",
  glossary: "Glossary",
  example: "Example",
  comparison: "Comparison",
  checklist: "Checklist",
  reference: "Reference",
  "tool-guide": "Guide",
};

export function relatedItemsFor(slugs: string[]): RelatedItem[] {
  return slugs.flatMap((slug) => {
    const item = getKnowledgeItemBySlug(slug);
    return item ? [{ href: `${TYPE_PATHS[item.type]}/${item.slug}`, title: item.title, tag: TAG_LABELS[item.type] }] : [];
  });
}

/** End-of-article reading list: mono type tag, title, whole-row hover. */
export default function RelatedArticles({ items }: { items: RelatedItem[] }) {
  if (items.length === 0) return null;

  return (
    <section className={styles.relatedSection} aria-labelledby="related-heading">
      <h2 id="related-heading" className={styles.endHeading}>Keep reading</h2>
      <ul className={styles.relatedList}>
        {items.map((item) => (
          <li key={item.href} className={styles.relatedItem}>
            <Link href={item.href} className={styles.relatedLink}>
              <span className={styles.relatedTag}>{item.tag}</span>
              <span className={styles.relatedTitle}>{item.title}</span>
              <MaterialIcon name="arrow_forward" size="sm" className={styles.rowArrow} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
