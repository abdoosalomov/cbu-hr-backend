import { IsIn, IsInt, IsNotEmpty, IsString, IsUrl, Matches, Max, Min, MinLength, validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';

import { NODE_ENV, type NodeEnv } from './global-constants.js';

export class EnvironmentVariables {
    @IsInt()
    @Min(1)
    @Max(65535)
    PORT: number = 4545;

    @IsString()
    @IsNotEmpty()
    APP_COMMIT: string = 'dev';

    @IsIn(Object.values(NODE_ENV))
    NODE_ENV: NodeEnv = NODE_ENV.DEVELOPMENT;

    @Matches(/^postgres(ql)?:\/\//)
    DATABASE_URL!: string;

    @Matches(/^rediss?:\/\//)
    REDIS_URL!: string;

    @IsUrl({ require_tld: false, protocols: ['http', 'https'], require_protocol: true })
    CORS_ORIGIN!: string;

    @IsString()
    @MinLength(32)
    JWT_SECRET!: string;
}

export class SeedEnvironmentVariables {
    @Matches(/^postgres(ql)?:\/\//)
    DATABASE_URL!: string;

    @IsString()
    @IsNotEmpty()
    SEED_SUPERADMIN_LOGIN!: string;

    @IsString()
    @MinLength(8)
    SEED_SUPERADMIN_PASSWORD!: string;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
    const env = plainToInstance(EnvironmentVariables, config, {
        enableImplicitConversion: true,
    });

    const errors = validateSync(env);
    if (errors.length > 0) throw new Error(errors.toString());
    return env;
}

export function validateSeedEnv(config: Record<string, unknown>): SeedEnvironmentVariables {
    const env = plainToInstance(SeedEnvironmentVariables, config, {
        enableImplicitConversion: true,
    });

    const errors = validateSync(env);
    if (errors.length > 0) throw new Error(errors.toString());
    return env;
}
