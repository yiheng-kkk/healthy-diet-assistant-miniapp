// components/EnhancedInput/EnhancedInput.js
const InteractionUtils = require('../../utils/interactionUtils')

Component({
  properties: {
    // 输入值
    value: {
      type: String,
      value: ''
    },
    // 输入类型
    type: {
      type: String,
      value: 'text' // text, number, password, textarea
    },
    // 占位符
    placeholder: {
      type: String,
      value: ''
    },
    // 标签
    label: {
      type: String,
      value: ''
    },
    // 是否必填
    required: {
      type: Boolean,
      value: false
    },
    // 是否禁用
    disabled: {
      type: Boolean,
      value: false
    },
    // 最大长度
    maxlength: {
      type: Number,
      value: -1
    },
    // 最小长度
    minlength: {
      type: Number,
      value: 0
    },
    // 验证规则
    rules: {
      type: Array,
      value: []
    },
    // 错误消息
    errorMessage: {
      type: String,
      value: ''
    },
    // 成功消息
    successMessage: {
      type: String,
      value: ''
    },
    // 帮助文本
    helpText: {
      type: String,
      value: ''
    },
    // 是否显示字符计数
    showCount: {
      type: Boolean,
      value: false
    },
    // 是否自动聚焦
    autoFocus: {
      type: Boolean,
      value: false
    },
    // 是否显示清除按钮
    clearable: {
      type: Boolean,
      value: false
    },
    // 前缀图标
    prefixIcon: {
      type: String,
      value: ''
    },
    // 后缀图标
    suffixIcon: {
      type: String,
      value: ''
    },
    // 输入框大小
    size: {
      type: String,
      value: 'medium' // small, medium, large
    },
    // 自定义样式类
    customClass: {
      type: String,
      value: ''
    },
    // 实时验证
    validateOnInput: {
      type: Boolean,
      value: true
    },
    // 失焦验证
    validateOnBlur: {
      type: Boolean,
      value: true
    }
  },

  data: {
    focused: false,
    hasError: false,
    hasSuccess: false,
    currentErrorMessage: '',
    currentSuccessMessage: '',
    showPassword: false,
    inputValue: '',
    validating: false
  },

  observers: {
    'value': function(newValue) {
      this.setData({
        inputValue: newValue || ''
      })
    },
    'errorMessage': function(message) {
      this.setData({
        currentErrorMessage: message,
        hasError: !!message,
        hasSuccess: false
      })
    },
    'successMessage': function(message) {
      this.setData({
        currentSuccessMessage: message,
        hasSuccess: !!message,
        hasError: false
      })
    }
  },

  lifetimes: {
    attached() {
      this.setData({
        inputValue: this.properties.value || ''
      })
    }
  },

  methods: {
    // 输入事件
    onInput(e) {
      const value = e.detail.value
      this.setData({ inputValue: value })
      
      // 触发输入事件
      this.triggerEvent('input', {
        value,
        cursor: e.detail.cursor
      })
      
      // 实时验证
      if (this.properties.validateOnInput) {
        this.debounceValidate(value)
      }
      
      // 清除错误状态
      if (this.data.hasError && value !== '') {
        this.clearError()
      }
    },

    // 聚焦事件
    onFocus(e) {
      this.setData({ focused: true })
      
      // 触觉反馈
      InteractionUtils.hapticFeedback('light')
      
      this.triggerEvent('focus', {
        value: e.detail.value,
        height: e.detail.height
      })
    },

    // 失焦事件
    onBlur(e) {
      this.setData({ focused: false })
      
      const value = e.detail.value
      
      // 失焦验证
      if (this.properties.validateOnBlur) {
        this.validateValue(value)
      }
      
      this.triggerEvent('blur', {
        value,
        cursor: e.detail.cursor
      })
    },

    // 确认事件
    onConfirm(e) {
      const value = e.detail.value
      this.validateValue(value)
      
      this.triggerEvent('confirm', {
        value
      })
    },

    // 清除输入
    onClear() {
      this.setData({ 
        inputValue: '',
        hasError: false,
        hasSuccess: false,
        currentErrorMessage: '',
        currentSuccessMessage: ''
      })
      
      // 触觉反馈
      InteractionUtils.hapticFeedback('light')
      
      this.triggerEvent('input', { value: '' })
      this.triggerEvent('clear')
    },

    // 切换密码显示
    togglePassword() {
      this.setData({
        showPassword: !this.data.showPassword
      })
      
      // 触觉反馈
      InteractionUtils.hapticFeedback('light')
    },

    // 前缀图标点击
    onPrefixIconTap() {
      this.triggerEvent('prefixicontap')
    },

    // 后缀图标点击
    onSuffixIconTap() {
      this.triggerEvent('suffixicontap')
    },

    // 验证输入值
    validateValue(value) {
      if (this.data.validating) return
      
      this.setData({ validating: true })
      
      const rules = this.properties.rules || []
      const formData = { [this.properties.label || 'field']: value }
      const fieldRules = { field: { ...rules[0], label: this.properties.label } }
      
      // 使用工具类验证
      const result = InteractionUtils.validateForm(formData, fieldRules)
      
      if (!result.isValid && result.firstError) {
        this.showError(result.firstError.message)
      } else if (value && this.properties.successMessage) {
        this.showSuccess(this.properties.successMessage)
      } else {
        this.clearError()
        this.clearSuccess()
      }
      
      this.setData({ validating: false })
      
      // 触发验证事件
      this.triggerEvent('validate', {
        valid: result.isValid,
        errors: result.errors,
        value
      })
      
      return result.isValid
    },

    // 防抖验证
    debounceValidate: InteractionUtils.debounce(function(value) {
      this.validateValue(value)
    }, 500),

    // 显示错误
    showError(message) {
      this.setData({
        hasError: true,
        hasSuccess: false,
        currentErrorMessage: message,
        currentSuccessMessage: ''
      })
      
      // 触觉反馈
      InteractionUtils.hapticFeedback('medium')
    },

    // 显示成功
    showSuccess(message) {
      this.setData({
        hasSuccess: true,
        hasError: false,
        currentSuccessMessage: message,
        currentErrorMessage: ''
      })
      
      // 触觉反馈
      InteractionUtils.hapticFeedback('light')
    },

    // 清除错误
    clearError() {
      this.setData({
        hasError: false,
        currentErrorMessage: ''
      })
    },

    // 清除成功
    clearSuccess() {
      this.setData({
        hasSuccess: false,
        currentSuccessMessage: ''
      })
    },

    // 获取输入框样式类
    getInputClass() {
      const classes = ['enhanced-input']
      
      classes.push(`input-${this.properties.size}`)
      
      if (this.data.focused) {
        classes.push('input-focused')
      }
      
      if (this.data.hasError) {
        classes.push('input-error')
      }
      
      if (this.data.hasSuccess) {
        classes.push('input-success')
      }
      
      if (this.properties.disabled) {
        classes.push('input-disabled')
      }
      
      if (this.properties.customClass) {
        classes.push(this.properties.customClass)
      }
      
      return classes.join(' ')
    },

    // 获取容器样式类
    getContainerClass() {
      const classes = ['input-container']
      
      if (this.properties.required) {
        classes.push('input-required')
      }
      
      return classes.join(' ')
    },

    // 获取字符计数
    getCharCount() {
      const current = this.data.inputValue.length
      const max = this.properties.maxlength
      
      if (max > 0) {
        return `${current}/${max}`
      }
      
      return current.toString()
    },

    // 外部调用验证方法
    validate() {
      return this.validateValue(this.data.inputValue)
    },

    // 外部调用清除方法
    clear() {
      this.onClear()
    },

    // 外部调用聚焦方法
    focus() {
      // 由于小程序限制，无法直接调用聚焦
      this.triggerEvent('requestfocus')
    }
  }
})