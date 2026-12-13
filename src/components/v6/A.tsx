import Link from 'next/link';
import type { AnchorHTMLAttributes } from 'react';

/** Internal paths use client navigation; hashes and external URLs stay plain anchors. */
export function A({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  if (href.startsWith('/')) return <Link href={href} {...(rest as object)}>{children}</Link>;
  return <a href={href} {...rest}>{children}</a>;
}
