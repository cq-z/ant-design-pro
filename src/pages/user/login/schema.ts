export type LoginTabType = 'account' | 'mobile';

type Translate = (id: string, defaultMessage: string) => string;

/**
 * 登录表单的 amis schema。
 *
 * 只描述表单本身（字段 / 校验 / 勾选项 / 提交按钮），
 * 页面外壳（背景、卡片、Logo、Tabs、Footer）仍由项目组件渲染，
 * 这样 amis 不接管全局样式与主题 token，暗色模式和 antd 主题都能正常工作。
 */
export function createLoginSchema(type: LoginTabType, t: Translate) {
  const accountFields = [
    {
      type: 'input-text',
      name: 'username',
      size: 'lg',
      label: false,
      placeholder: t(
        'pages.login.username.placeholder',
        '用户名: admin or user',
      ),
      required: true,
      validationErrors: {
        isRequired: t('pages.login.username.required', '请输入用户名!'),
      },
    },
    {
      type: 'input-password',
      name: 'password',
      size: 'lg',
      label: false,
      placeholder: t('pages.login.password.placeholder', '密码: ant.design'),
      required: true,
      validationErrors: {
        isRequired: t('pages.login.password.required', '请输入密码！'),
      },
    },
  ];

  const mobileFields = [
    {
      type: 'input-text',
      name: 'mobile',
      size: 'lg',
      label: false,
      placeholder: t('pages.login.phoneNumber.placeholder', '手机号'),
      required: true,
      validations: { isPhoneNumber: true },
      validationErrors: {
        isRequired: t('pages.login.phoneNumber.required', '请输入手机号！'),
        isPhoneNumber: t('pages.login.phoneNumber.invalid', '手机号格式错误！'),
      },
    },
    {
      type: 'input-text',
      name: 'captcha',
      size: 'lg',
      label: false,
      placeholder: t('pages.login.captcha.placeholder', '请输入验证码'),
      required: true,
      validationErrors: {
        isRequired: t('pages.login.captcha.required', '请输入验证码！'),
      },
      addOn: {
        type: 'button',
        label: t('pages.login.phoneLogin.getVerificationCode', '获取验证码'),
        size: 'lg',
        // 自定义 actionType，交给 AmisRenderer 的 onAction 处理
        actionType: 'send-captcha',
        className: 'login-captcha-btn',
      },
    },
  ];

  return {
    type: 'form',
    name: 'loginForm',
    wrapWithPanel: false,
    className: 'login-amis-form',
    body: [
      ...(type === 'account' ? accountFields : mobileFields),
      {
        type: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        className: 'login-form-extra',
        items: [
          {
            type: 'checkbox',
            name: 'autoLogin',
            option: t('pages.login.rememberMe', '自动登录'),
            label: false,
          },
          {
            type: 'button',
            label: t('pages.login.forgotPassword', '忘记密码'),
            level: 'link',
            size: 'sm',
            actionType: 'forgot-password',
            className: 'login-forgot-btn',
          },
        ],
      },
      {
        type: 'submit',
        label: t('pages.login.submit', '登录'),
        level: 'primary',
        size: 'lg',
        block: true,
        className: 'login-submit-btn',
      },
    ],
  };
}
