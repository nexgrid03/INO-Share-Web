import { StatusScreen } from '@/components/StatusScreen';

/** Global 404 (e.g. an unknown route). Share-specific "not found" is handled
 *  inside the share page so it can show the branded status screen with context. */
export default function NotFound() {
  return <StatusScreen kind="not_found" />;
}
