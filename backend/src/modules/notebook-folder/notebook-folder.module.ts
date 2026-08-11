import { Module } from '@nestjs/common';
import { NotebookFolderController } from './notebook-folder.controller';
import { NotebookFolderService } from './notebook-folder.service';

@Module({
  controllers: [NotebookFolderController],
  providers: [NotebookFolderService],
  exports: [NotebookFolderService],
})
export class NotebookFolderModule {}
