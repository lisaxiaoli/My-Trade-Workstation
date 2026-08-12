import { Module } from '@nestjs/common';
import { NotebookAiService } from './notebook-ai.service';
import { NotebookController } from './notebook.controller';
import { NotebookService } from './notebook.service';

@Module({
  controllers: [NotebookController],
  providers: [NotebookService, NotebookAiService],
  exports: [NotebookService],
})
export class NotebookModule {}
