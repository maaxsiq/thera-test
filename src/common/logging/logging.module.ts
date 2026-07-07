import { Global, Module } from '@nestjs/common';
import { HttpLoggingInterceptor } from './http-logging.interceptor';
import { StructuredLogger } from './structured-logger.service';

@Global()
@Module({
  providers: [StructuredLogger, HttpLoggingInterceptor],
  exports: [StructuredLogger, HttpLoggingInterceptor],
})
export class LoggingModule {}
