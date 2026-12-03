import Image from 'next/image';
import { avatarImage } from '@/lib/avatars';
export default function AvatarImage({ avatarId, size = 72, alt = '' }: { avatarId: string; size?: number; alt?: string }) {
  const src = avatarImage(avatarId);
  return src ? <Image src={src} alt={alt} width={size} height={size} unoptimized style={{ display: 'block', objectFit: 'contain', maxWidth: '100%', height: 'auto' }} /> : null;
}
