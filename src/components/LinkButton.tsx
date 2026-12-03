'use client';

import Link from 'next/link';
import Button, { type ButtonProps } from '@mui/material/Button';

type LinkButtonProps = Pick<ButtonProps, 'children' | 'variant' | 'size' | 'color'> & { href: string };

export default function LinkButton(props: LinkButtonProps) {
  return <Button component={Link} {...props} />;
}
