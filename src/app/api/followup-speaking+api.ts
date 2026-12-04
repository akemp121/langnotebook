import { reviewHandler } from '../../server/reviewHandler';
export function POST(request: Request): Promise<Response> { return reviewHandler(request, true); }
