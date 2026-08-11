import { useEffect, type ReactElement } from 'react';
import {
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Select,
  Spin,
  Tabs,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  ChecklistFieldsEditor,
  type ChecklistFieldFormValue,
} from '@/components/business/ChecklistFieldsEditor';
import { ChecklistModuleCard } from '@/components/business/ChecklistModuleCard';
import { useChecklist, type ChecklistGroup } from '@/hooks/use-checklist';
import type {
  ChecklistCheckPoint,
  CreateChecklistDto,
  Tag as TagType,
  UpdateChecklistModuleDto,
} from '@/types/api';

const TAG_COLORS = [
  'blue',
  'green',
  'orange',
  'purple',
  'cyan',
  'magenta',
  'gold',
  'lime',
] as const;

function getTagColor(tag: TagType, tags: TagType[]): string {
  const index = tags.findIndex((item) => item.id === tag.id);
  return TAG_COLORS[index >= 0 ? index % TAG_COLORS.length : 0];
}

function emptyPoint(): ChecklistCheckPoint {
  return { text: '', important: false };
}

interface CreateFormValues {
  tagId: string;
  moduleName: string;
  fields: ChecklistFieldFormValue[];
}

interface EditFormValues {
  tagId: string;
  moduleName: string;
  fields: ChecklistFieldFormValue[];
}

function normalizeFields(
  fields: ChecklistFieldFormValue[],
): Array<{ id?: string; fieldName: string; checkPoints: ChecklistCheckPoint[] }> {
  return fields
    .map((field) => ({
      id: field.id,
      fieldName: field.fieldName.trim(),
      checkPoints: (field.checkPoints ?? [])
        .map((point) => ({
          text: (point?.text ?? '').trim(),
          important: point?.important === true,
        }))
        .filter((point) => point.text.length > 0),
    }))
    .filter((field) => field.fieldName.length > 0);
}

export function ChecklistPage(): ReactElement {
  const {
    tags,
    groups,
    loading,
    activeTagId,
    setActiveTagId,
    createOpen,
    setCreateOpen,
    editGroup,
    setEditGroup,
    creating,
    updating,
    deleting,
    createChecklist,
    updateChecklistModule,
    deleteModule,
    deleteField,
    deleteCheckPoint,
    toggleCheckPointImportant,
  } = useChecklist();

  const [form] = Form.useForm<CreateFormValues>();
  const [editForm] = Form.useForm<EditFormValues>();

  useEffect(() => {
    if (createOpen) {
      form.setFieldsValue({
        tagId: activeTagId === 'all' ? undefined : activeTagId,
        moduleName: '',
        fields: [{ fieldName: '', checkPoints: [emptyPoint()] }],
      });
    }
  }, [createOpen, activeTagId, form]);

  useEffect(() => {
    if (editGroup) {
      editForm.setFieldsValue({
        tagId: editGroup.tagId,
        moduleName: editGroup.moduleName,
        fields: editGroup.items.map((item) => ({
          id: item.id,
          fieldName: item.fieldName,
          checkPoints:
            item.checkPoints.length > 0
              ? item.checkPoints.map((point) => ({
                  text: point.text,
                  important: point.important,
                }))
              : [emptyPoint()],
        })),
      });
    }
  }, [editGroup, editForm]);

  const handleSubmit = async (): Promise<void> => {
    const values = await form.validateFields();
    const fields = normalizeFields(values.fields);

    if (fields.length === 0) {
      form.setFields([{ name: 'fields', errors: ['至少添加1个字段'] }]);
      return;
    }

    const emptyPointField = fields.find((field) => field.checkPoints.length === 0);
    if (emptyPointField) {
      Modal.warning({
        title: '请完善检查要点',
        content: `字段「${emptyPointField.fieldName}」至少需要1条检查要点`,
      });
      return;
    }

    const dto: CreateChecklistDto = {
      tagId: values.tagId,
      moduleName: values.moduleName.trim(),
      fields: fields.map(({ fieldName, checkPoints }) => ({ fieldName, checkPoints })),
    };

    const ok = await createChecklist(dto);
    if (ok) {
      form.resetFields();
    }
  };

  const handleEditSubmit = async (): Promise<void> => {
    if (!editGroup) {
      return;
    }

    const values = await editForm.validateFields();
    const fields = normalizeFields(values.fields);

    if (fields.length === 0) {
      editForm.setFields([{ name: 'fields', errors: ['至少保留1个字段'] }]);
      return;
    }

    const emptyPointField = fields.find((field) => field.checkPoints.length === 0);
    if (emptyPointField) {
      Modal.warning({
        title: '请完善检查要点',
        content: `字段「${emptyPointField.fieldName}」至少需要1条检查要点`,
      });
      return;
    }

    const dto: UpdateChecklistModuleDto = {
      originalTagId: editGroup.tagId,
      originalModuleName: editGroup.moduleName,
      tagId: values.tagId,
      moduleName: values.moduleName.trim(),
      fields,
    };

    const ok = await updateChecklistModule(dto);
    if (ok) {
      editForm.resetFields();
    }
  };

  const openEditModal = (group: ChecklistGroup): void => {
    setEditGroup(group);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          className="flex-1"
          activeKey={activeTagId}
          onChange={(key) => setActiveTagId(key as string | 'all')}
          items={[
            { key: 'all', label: '全部' },
            ...tags.map((tag) => ({ key: tag.id, label: tag.name })),
          ]}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          新建清单模板
        </Button>
      </div>

      <Spin spinning={loading || deleting}>
        {groups.length === 0 ? (
          <Empty description="暂无检查清单，点击右上角新建" />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {groups.map((group) => (
              <ChecklistModuleCard
                key={group.key}
                group={group}
                tagColor={getTagColor(group.tag, tags)}
                onEdit={openEditModal}
                onDeleteModule={(moduleName, tagId) => {
                  void deleteModule(moduleName, tagId);
                }}
                onDeleteField={(id) => {
                  void deleteField(id);
                }}
                onDeleteCheckPoint={(id, index) => {
                  void deleteCheckPoint(id, index);
                }}
                onToggleImportant={(id, index) => {
                  void toggleCheckPointImportant(id, index);
                }}
              />
            ))}
          </div>
        )}
      </Spin>

      <Modal
        title="新建清单模板"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => void handleSubmit()}
        confirmLoading={creating}
        destroyOnClose
        okText="创建"
        cancelText="取消"
        width={640}
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="tagId"
            label="标签"
            rules={[{ required: true, message: '请选择标签' }]}
          >
            <Select
              placeholder="请选择标签"
              options={tags.map((tag) => ({
                value: tag.id,
                label: tag.name,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="moduleName"
            label="模块名"
            rules={[{ required: true, message: '请输入模块名' }]}
          >
            <Input placeholder="例如：报价单 / 邮件模板" maxLength={100} />
          </Form.Item>

          <Form.List
            name="fields"
            rules={[
              {
                validator: async (_, value: ChecklistFieldFormValue[] | undefined) => {
                  if (!value || value.length < 1) {
                    return Promise.reject(new Error('至少添加1个字段'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <ChecklistFieldsEditor
                fields={fields}
                add={add}
                remove={remove}
                errors={errors}
              />
            )}
          </Form.List>
        </Form>
      </Modal>

      <Modal
        title="编辑清单"
        open={!!editGroup}
        onCancel={() => setEditGroup(null)}
        onOk={() => void handleEditSubmit()}
        confirmLoading={updating}
        destroyOnClose
        okText="保存"
        cancelText="取消"
        width={640}
      >
        <Form form={editForm} layout="vertical" className="mt-4">
          <Form.Item
            name="tagId"
            label="标签"
            rules={[{ required: true, message: '请选择标签' }]}
          >
            <Select
              placeholder="请选择标签"
              options={tags.map((tag) => ({
                value: tag.id,
                label: tag.name,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="moduleName"
            label="模块名"
            rules={[{ required: true, message: '请输入模块名' }]}
          >
            <Input placeholder="例如：报价单 / 邮件模板" maxLength={100} />
          </Form.Item>

          <Form.List
            name="fields"
            rules={[
              {
                validator: async (_, value: ChecklistFieldFormValue[] | undefined) => {
                  if (!value || value.length < 1) {
                    return Promise.reject(new Error('至少保留1个字段'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <ChecklistFieldsEditor
                fields={fields}
                add={add}
                remove={remove}
                errors={errors}
                showFieldId
              />
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
