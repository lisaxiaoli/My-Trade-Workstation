import type { ReactElement } from 'react';
import { Typography, Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

interface PromptTemplateImageUploadProps {
  fileList: UploadFile[];
  isBusy: boolean;
  onFileReady: (file: File, previewUrl: string) => void;
  onRemove: () => boolean | void;
}

export function PromptTemplateImageUpload({
  fileList,
  isBusy,
  onFileReady,
  onRemove,
}: PromptTemplateImageUploadProps): ReactElement {
  return (
    <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-4 pt-3">
      <Typography.Text className="mb-2 block text-sm">
        从图片提取（推荐）
      </Typography.Text>
      <Upload
        accept="image/jpeg,image/png,image/webp,image/gif"
        maxCount={1}
        listType="picture-card"
        fileList={fileList}
        disabled={isBusy}
        beforeUpload={(file) => {
          if (isBusy) {
            message.info('正在识别中，请稍候…');
            return Upload.LIST_IGNORE;
          }
          if (!IMAGE_TYPES.has(file.type)) {
            message.error('仅支持 JPEG、PNG、WebP、GIF');
            return Upload.LIST_IGNORE;
          }
          const url = URL.createObjectURL(file);
          onFileReady(file, url);
          return false;
        }}
        onRemove={() => {
          if (isBusy) {
            message.info('正在识别中，请稍候…');
            return false;
          }
          return onRemove() ?? true;
        }}
      >
        {fileList.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-2">
            <UploadOutlined className="text-xl" />
            <span className="text-xs">{isBusy ? '识别中…' : '上传截图'}</span>
          </div>
        ) : null}
      </Upload>
      <Typography.Text type="secondary" className="mt-1 block text-xs">
        使用豆包视觉模型识别截图中的提示词并自动生成变量模板
      </Typography.Text>
    </div>
  );
}
