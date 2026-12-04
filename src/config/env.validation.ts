import { IsIn, IsInt, IsNotEmpty, IsString, Max, Min, validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';

export class EnvironmentVariables {
    @IsInt()
    @Min(1)
    @Max(65535)
    PORT: number = 4545;

    @IsString()
    @IsNotEmpty()
    APP_COMMIT: string = 'dev';

    @IsIn(['development', 'production'])
    NODE_ENV: 'development' | 'production' = 'development';
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
    const env = plainToInstance(EnvironmentVariables, config, {
        enableImplicitConversion: true,
    });

    const errors = validateSync(env);
    if (errors.length > 0) throw new Error(errors.toString());
    return env;
}
