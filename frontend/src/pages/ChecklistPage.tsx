import { useEffect, type ReactElement, type ReactNode } from 'react';
import {
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Select,
  Spin,
  Tabs,
  Typography,
} from 'antd';
import type { FormListFieldData } from 'antd/es/form/FormList';
import {
  DeleteOutlined,
  MinusCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { ChecklistModuleCard } from '@/components/business/ChecklistModuleCard';
import { useChecklist, type ChecklistGroup } from '@/hooks/use-checklist';
import type { CreateChecklistDto, Tag as TagType, UpdateChecklistModuleDto } from '@/types/api';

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

interface CreateFieldFormValue {
  fieldName: string;
  checkPoints: string[];
}

interface EditFieldFormValue extends CreateFieldFormValue {
  id?: string;
}

interface CreateFormValues {
  tagId: string;
  moduleName: string;
  fields: CreateFieldFormValue[];
}

interface EditFormValues {
  tagId: string;
  moduleName: string;
  fields: EditFieldFormValue[];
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
  } = useChecklist();

  const [form] = Form.useForm<CreateFormValues>();
  const [editForm] = Form.useForm<EditFormValues>();

  useEffect(() => {
    if (createOpen) {
      form.setFieldsValue({
        tagId: activeTagId === 'all' ? undefined : activeTagId,
        moduleName: '',
        fields: [{ fieldName: '', checkPoints: [''] }],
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
          checkPoints: item.checkPoints.length > 0 ? item.checkPoints : [''],
        })),
      });
    }
  }, [editGroup, editForm]);

  const handleSubmit = async (): Promise<void> => {
    const values = await form.validateFields();
    const fields = values.fields
      .map((field) => ({
        fieldName: field.fieldName.trim(),
        checkPoints: field.checkPoints
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      }))
      .filter((field) => field.fieldName.length > 0);

    if (fields.length === 0) {
      form.setFields([
        { name: 'fields', errors: ['至少添加1个字段'] },
      ]);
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
      fields,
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
    const fields = values.fields
      .map((field) => ({
        id: field.id,
        fieldName: field.fieldName.trim(),
        checkPoints: field.checkPoints
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      }))
      .filter((field) => field.fieldName.length > 0);

    if (fields.length === 0) {
      editForm.setFields([
        { name: 'fields', errors: ['至少保留1个字段'] },
      ]);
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

  const renderFieldList = (
    fields: FormListFieldData[],
    add: (defaultValue?: CreateFieldFormValue | EditFieldFormValue) => void,
    remove: (index: number | number[]) => void,
    errors: ReactNode[],
    showFieldId = false,
  ): ReactElement => (
    <div className="flex flex-col gap-3">
      <Typography.Text strong>字段列表</Typography.Text>
      {fields.map((field) => (
        <div
          key={field.key}
          className="rounded-lg border border-gray-200 bg-gray-50 p-3"
        >
          <div className="mb-2 flex items-center justify-between">
            <Typography.Text type="secondary">
              字段 {field.name + 1}
            </Typography.Text>
            {fields.length > 1 ? (
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                onClick={() => remove(field.name)}
              >
                移除字段
              </Button>
            ) : null}
          </div>

          {showFieldId ? (
            <Form.Item name={[field.name, 'id']} hidden>
              <Input />
            </Form.Item>
          ) : null}

          <Form.Item
            name={[field.name, 'fieldName']}
            label="字段名"
            rules={[{ required: true, message: '请输入字段名' }]}
          >
            <Input placeholder="例如：单价 / 收件人" maxLength={100} />
          </Form.Item>

          <Form.List
            name={[field.name, 'checkPoints']}
            rules={[
              {
                validator: async (_, value: string[] | undefined) => {
                  if (!value || value.length < 1) {
                    return Promise.reject(new Error('至少填写1条检查要点'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            {(pointFields, pointOps, pointMeta) => (
              <div className="flex flex-col gap-2">
                <Typography.Text>检查要点</Typography.Text>
                {pointFields.map((pointField) => (
                  <div key={pointField.key} className="flex items-center gap-2">
                    <Form.Item
                      {...pointField}
                      name={pointField.name}
                      rules={[{ required: true, message: '请输入检查要点' }]}
                      className="mb-0 flex-1"
                    >
                      <Input placeholder="请输入检查要点" />
                    </Form.Item>
                    {pointFields.length > 1 ? (
                      <MinusCircleOutlined
                        className="text-gray-400 hover:text-red-500"
                        onClick={() => pointOps.remove(pointField.name)}
                      />
                    ) : null}
                  </div>
                ))}
                <Button
                  type="dashed"
                  size="small"
                  onClick={() => pointOps.add('')}
                  icon={<PlusOutlined />}
                >
                  添加检查要点
                </Button>
                <Form.ErrorList errors={pointMeta.errors} />
              </div>
            )}
          </Form.List>
        </div>
      ))}
      <Button
        type="dashed"
        block
        icon={<PlusOutlined />}
        onClick={() => add({ fieldName: '', checkPoints: [''] })}
      >
        添加字段
      </Button>
      <Form.ErrorList errors={errors} />
    </div>
  );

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
                validator: async (_, value: CreateFieldFormValue[] | undefined) => {
                  if (!value || value.length < 1) {
                    return Promise.reject(new Error('至少添加1个字段'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) =>
              renderFieldList(fields, add, remove, errors)
            }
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
                validator: async (_, value: EditFieldFormValue[] | undefined) => {
                  if (!value || value.length < 1) {
                    return Promise.reject(new Error('至少保留1个字段'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) =>
              renderFieldList(fields, add, remove, errors, true)
            }
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
