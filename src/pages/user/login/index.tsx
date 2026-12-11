import {
  AlipayCircleOutlined,
  TaobaoCircleOutlined,
  WeiboCircleOutlined,
} from '@ant-design/icons';
import {
  FormattedMessage,
  Helmet,
  SelectLang,
  useIntl,
  useModel,
} from '@umijs/max';
import { Alert, App, Tabs } from 'antd';
import { createStyles } from 'antd-style';
import React, {
  startTransition,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { Footer } from '@/components';
import AmisRenderer from '@/components/AmisRenderer';
import { login } from '@/services/ant-design-pro/api';
import { getFakeCaptcha } from '@/services/ant-design-pro/login';
import Settings from '../../../../config/defaultSettings';
import { createLoginSchema, type LoginTabType } from './schema';

/**
 * Validate redirect URL to prevent open redirect attacks.
 * Only allow same-origin relative paths starting with '/'.
 */
const getSafeRedirectUrl = (redirect: string | null): string => {
  if (!redirect?.startsWith('/')) return '/';

  if (redirect.startsWith('//')) return '/';

  try {
    const parsed = new URL(redirect, window.location.origin);
    if (parsed.origin !== window.location.origin) return '/';
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
};

const useStyles = createStyles(({ token, css }) => {
  return {
    /**
     * 把 amis 表单的尺寸对齐到 antd 的 large 控件规格，
     * 只作用于本页 AmisRenderer 的作用域内。
     */
    formScope: css`
      .cxd-Form-item {
        margin-bottom: ${token.marginLG}px;
      }

      .cxd-TextControl-input {
        min-height: ${token.controlHeightLG}px;
        font-size: ${token.fontSize}px;
        border-radius: ${token.borderRadius}px;
      }

      .cxd-Button--size-lg {
        height: ${token.controlHeightLG}px;
        font-size: ${token.fontSize}px;
        border-radius: ${token.borderRadius}px;
      }

      .cxd-Button--link {
        padding-right: 0;
      }

      .cxd-Checkbox {
        font-size: ${token.fontSize}px;
      }
    `,
    action: {
      marginLeft: '8px',
      color: 'rgba(0, 0, 0, 0.2)',
      fontSize: '24px',
      verticalAlign: 'middle',
      cursor: 'pointer',
      transition: 'color 0.3s',
      '&:hover': {
        color: token.colorPrimaryActive,
      },
    },
    lang: {
      width: 42,
      height: 42,
      lineHeight: '42px',
      position: 'fixed',
      right: 16,
      borderRadius: token.borderRadius,
      ':hover': {
        backgroundColor: token.colorBgTextHover,
      },
    },
    container: {
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'auto',
      backgroundImage:
        "url('https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/V-_oS6r-i7wAAAAAAAAAAAAAFl94AQBr')",
      backgroundSize: '100% 100%',
    },
    content: {
      flex: '1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 0',
    },
    card: {
      width: 380,
      maxWidth: '90vw',
      padding: '40px 32px 32px',
      background: token.colorBgContainer,
      borderRadius: token.borderRadiusLG,
      boxShadow: token.boxShadowTertiary,
    },
    brand: {
      marginBottom: 24,
      textAlign: 'center',
    },
    logo: {
      width: 44,
      height: 44,
    },
    title: {
      margin: '12px 0 4px',
      color: token.colorText,
      fontWeight: 600,
      fontSize: 30,
      lineHeight: 1.4,
    },
    subTitle: {
      color: token.colorTextSecondary,
      fontSize: token.fontSize,
      lineHeight: 1.6,
    },
    otherLogin: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      marginTop: 24,
      color: token.colorTextTertiary,
      fontSize: token.fontSizeSM,
    },
  };
});

const ActionIcons = () => {
  const { styles } = useStyles();

  return (
    <>
      <AlipayCircleOutlined
        key="AlipayCircleOutlined"
        className={styles.action}
      />
      <TaobaoCircleOutlined
        key="TaobaoCircleOutlined"
        className={styles.action}
      />
      <WeiboCircleOutlined
        key="WeiboCircleOutlined"
        className={styles.action}
      />
    </>
  );
};

const Lang = () => {
  const { styles } = useStyles();

  return (
    <div className={styles.lang} data-lang>
      {SelectLang && <SelectLang />}
    </div>
  );
};

const LoginMessage: React.FC<{
  content: string;
}> = ({ content }) => {
  return (
    <Alert
      style={{
        marginBottom: 24,
      }}
      title={content}
      type="error"
      showIcon
    />
  );
};

const Login: React.FC = () => {
  const [userLoginState, setUserLoginState] = useState<API.LoginResult>({});
  const [type, setType] = useState<LoginTabType>('account');
  const { initialState, setInitialState } = useModel('@@initialState');
  const { styles } = useStyles();
  const { message } = App.useApp();
  const intl = useIntl();

  const translate = useCallback(
    (id: string, defaultMessage: string) =>
      intl.formatMessage({ id, defaultMessage }),
    [intl],
  );

  // 表单结构由 amis schema 描述，切换登录方式时重建
  const schema = useMemo(
    () => createLoginSchema(type, translate),
    [type, translate],
  );

  const fetchUserInfo = async () => {
    const userInfo = await initialState?.fetchUserInfo?.();
    if (userInfo) {
      startTransition(() => {
        setInitialState((s) => ({
          ...s,
          currentUser: userInfo,
        }));
      });
    }
  };

  const handleSubmit = async (values: API.LoginParams) => {
    try {
      // 登录
      const msg = await login({ ...values, type });
      if (msg.status === 'ok') {
        const defaultLoginSuccessMessage = intl.formatMessage({
          id: 'pages.login.success',
          defaultMessage: '登录成功！',
        });
        message.success(defaultLoginSuccessMessage);
        await fetchUserInfo();
        const urlParams = new URL(window.location.href).searchParams;
        const redirectUrl = getSafeRedirectUrl(urlParams.get('redirect'));
        window.location.href = redirectUrl;
        return;
      }
      // 如果失败去设置用户错误信息
      setUserLoginState(msg);
    } catch {
      const defaultLoginFailureMessage = intl.formatMessage({
        id: 'pages.login.failure',
        defaultMessage: '登录失败，请重试！',
      });
      message.error(defaultLoginFailureMessage);
    }
  };

  /** amis 表单校验通过后回调，只保留当前登录方式相关的字段 */
  const handleAmisSubmit = async (values: Record<string, any>) => {
    const payload: Record<string, any> = { ...values };
    if (type === 'account') {
      delete payload.mobile;
      delete payload.captcha;
    } else {
      delete payload.username;
      delete payload.password;
    }
    await handleSubmit(payload as API.LoginParams);
  };

  /** 处理 schema 里注册的自定义 actionType */
  const handleAmisAction = async (
    _e: any,
    action: any,
    data: Record<string, any>,
  ) => {
    if (action?.actionType === 'send-captcha') {
      const result = await getFakeCaptcha({ phone: data?.mobile });
      if (!result) {
        return;
      }
      message.success('获取验证码成功！验证码为：1234');
      return;
    }
    if (action?.actionType === 'forgot-password') {
      message.info('请联系管理员重置密码');
    }
  };

  const { status, type: loginType } = userLoginState;

  return (
    <div className={styles.container}>
      <Helmet>
        <title>
          {intl.formatMessage({
            id: 'menu.login',
            defaultMessage: '登录页',
          })}
          {Settings.title && ` - ${Settings.title}`}
        </title>
      </Helmet>
      <Lang />
      <div className={styles.content}>
        <div className={styles.card}>
          <div className={styles.brand}>
            <img className={styles.logo} alt="logo" src="/logo.svg" />
            <h1 className={styles.title}>Ant Design</h1>
            <div className={styles.subTitle}>
              {intl.formatMessage({
                id: 'pages.layouts.userLayout.title',
              })}
            </div>
          </div>
          <Tabs
            activeKey={type}
            onChange={(key) => setType(key as LoginTabType)}
            centered
            items={[
              {
                key: 'account',
                label: intl.formatMessage({
                  id: 'pages.login.accountLogin.tab',
                  defaultMessage: '账户密码登录',
                }),
              },
              {
                key: 'mobile',
                label: intl.formatMessage({
                  id: 'pages.login.phoneLogin.tab',
                  defaultMessage: '手机号登录',
                }),
              },
            ]}
          />

          {status === 'error' && loginType === 'account' && (
            <LoginMessage
              content={intl.formatMessage({
                id: 'pages.login.accountLogin.errorMessage',
                defaultMessage: '账户或密码错误(admin/ant.design)',
              })}
            />
          )}
          {status === 'error' && loginType === 'mobile' && (
            <LoginMessage content="验证码错误" />
          )}

          <AmisRenderer
            className={styles.formScope}
            schema={schema}
            session="login"
            onSubmit={handleAmisSubmit}
            onAction={handleAmisAction}
          />

          <div className={styles.otherLogin}>
            <FormattedMessage
              id="pages.login.loginWith"
              defaultMessage="其他登录方式"
            />
            <ActionIcons />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Login;
