import { Module } from '@nestjs/common';
import { PromptTemplateController } from './prompt-template.controller';
import { PromptTemplateService } from './prompt-template.service';
import { ArkPromptExtractService } from './ark-prompt-extract.service';

@Module({
  controllers: [PromptTemplateController],
  providers: [PromptTemplateService, ArkPromptExtractService],
})
export class PromptTemplateModule {}
