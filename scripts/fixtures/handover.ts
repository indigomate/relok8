import schema from '../../convex/schema';
import { convexTest } from 'convex-test';
const modules = import.meta.glob('../../convex/**/*.{ts,js}');
export const t = convexTest(schema, modules);
