import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';

import { ERROR_MESSAGES } from '@/common/messages/error-messages.js';
import type { AuthUser } from '@/auth/types/auth.types.js';

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser => {
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    if (!user) throw new UnauthorizedException(ERROR_MESSAGES.auth.unauthenticated);
    return user;
});
