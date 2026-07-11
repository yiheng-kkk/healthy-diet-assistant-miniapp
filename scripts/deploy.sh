#!/bin/bash

# 健康饮食助手部署脚本
set -e

# 配置变量
APP_NAME="healthy-diet-assistant"
DEPLOY_USER="deploy"
DEPLOY_HOST="your-server-ip"
DEPLOY_PATH="/var/www/$APP_NAME"
BACKUP_PATH="/var/backups/$APP_NAME"
LOG_FILE="/var/log/deploy-$APP_NAME.log"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}" | tee -a $LOG_FILE
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}" | tee -a $LOG_FILE
    exit 1
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}" | tee -a $LOG_FILE
}

# 检查必需的环境变量
check_env() {
    log "检查环境变量..."
    
    required_vars=("MONGODB_URI" "WECHAT_APP_ID" "WECHAT_APP_SECRET" "JWT_SECRET")
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            error "缺少必需的环境变量: $var"
        fi
    done
    
    log "环境变量检查完成"
}

# 运行测试
run_tests() {
    log "运行测试套件..."
    
    npm test || error "测试失败"
    npm run lint || error "代码检查失败"
    
    log "测试通过"
}

# 构建应用
build_app() {
    log "构建应用..."
    
    npm run build || error "构建失败"
    
    log "应用构建完成"
}

# 创建部署包
create_package() {
    log "创建部署包..."
    
    # 创建临时目录
    TEMP_DIR=$(mktemp -d)
    PACKAGE_DIR="$TEMP_DIR/$APP_NAME"
    
    mkdir -p $PACKAGE_DIR
    
    # 复制必要文件
    cp -r cloudfunctions $PACKAGE_DIR/
    cp -r config $PACKAGE_DIR/
    cp -r models $PACKAGE_DIR/
    cp -r services $PACKAGE_DIR/
    cp -r utils $PACKAGE_DIR/
    cp -r scripts $PACKAGE_DIR/
    cp package*.json $PACKAGE_DIR/
    cp app.js $PACKAGE_DIR/
    cp ecosystem.config.js $PACKAGE_DIR/
    
    # 创建压缩包
    cd $TEMP_DIR
    tar -czf "$APP_NAME-$(date +%Y%m%d-%H%M%S).tar.gz" $APP_NAME
    
    # 移动到当前目录
    mv "$APP_NAME-$(date +%Y%m%d-%H%M%S).tar.gz" $(pwd)/
    
    # 清理临时目录
    rm -rf $TEMP_DIR
    
    log "部署包创建完成"
}

# 备份当前版本
backup_current() {
    log "备份当前版本..."
    
    ssh $DEPLOY_USER@$DEPLOY_HOST "
        if [ -d '$DEPLOY_PATH' ]; then
            sudo mkdir -p $BACKUP_PATH
            sudo cp -r $DEPLOY_PATH $BACKUP_PATH/$APP_NAME-backup-\$(date +%Y%m%d-%H%M%S)
            echo '备份完成'
        else
            echo '没有找到现有版本，跳过备份'
        fi
    "
}

# 部署到服务器
deploy_to_server() {
    log "部署到服务器..."
    
    PACKAGE_FILE=$(ls $APP_NAME-*.tar.gz | head -n1)
    
    if [ -z "$PACKAGE_FILE" ]; then
        error "找不到部署包"
    fi
    
    # 上传部署包
    scp $PACKAGE_FILE $DEPLOY_USER@$DEPLOY_HOST:/tmp/
    
    # 在服务器上执行部署
    ssh $DEPLOY_USER@$DEPLOY_HOST "
        set -e
        
        # 停止现有服务
        sudo pm2 stop $APP_NAME || true
        
        # 创建部署目录
        sudo mkdir -p $DEPLOY_PATH
        cd $DEPLOY_PATH
        
        # 解压新版本
        sudo tar -xzf /tmp/$PACKAGE_FILE --strip-components=1
        sudo rm /tmp/$PACKAGE_FILE
        
        # 安装依赖
        sudo npm ci --production
        
        # 设置权限
        sudo chown -R $DEPLOY_USER:$DEPLOY_USER $DEPLOY_PATH
        
        # 运行数据库迁移
        npm run migrate || true
        
        # 启动服务
        pm2 start ecosystem.config.js --env production
        
        echo '部署完成'
    "
    
    log "服务器部署完成"
}

# 健康检查
health_check() {
    log "执行健康检查..."
    
    sleep 10
    
    # 检查服务状态
    ssh $DEPLOY_USER@$DEPLOY_HOST "
        pm2 status $APP_NAME
        
        # HTTP健康检查
        curl -f http://localhost:3000/health || exit 1
        
        echo '健康检查通过'
    "
    
    log "健康检查完成"
}

# 回滚函数
rollback() {
    warn "开始回滚..."
    
    ssh $DEPLOY_USER@$DEPLOY_HOST "
        # 停止当前服务
        sudo pm2 stop $APP_NAME || true
        
        # 找到最新的备份
        LATEST_BACKUP=\$(ls -t $BACKUP_PATH/ | head -n1)
        
        if [ -z \"\$LATEST_BACKUP\" ]; then
            echo '没有找到备份，无法回滚'
            exit 1
        fi
        
        # 恢复备份
        sudo rm -rf $DEPLOY_PATH
        sudo cp -r $BACKUP_PATH/\$LATEST_BACKUP $DEPLOY_PATH
        
        # 重启服务
        cd $DEPLOY_PATH
        pm2 start ecosystem.config.js --env production
        
        echo '回滚完成'
    "
    
    log "回滚完成"
}

# 主部署流程
main() {
    log "开始部署 $APP_NAME..."
    
    # 检查参数
    if [ "$1" = "rollback" ]; then
        rollback
        exit 0
    fi
    
    # 执行部署步骤
    check_env
    run_tests
    build_app
    create_package
    backup_current
    deploy_to_server
    
    # 健康检查
    if ! health_check; then
        error "健康检查失败，开始回滚..."
        rollback
        exit 1
    fi
    
    log "部署成功完成！"
}

# 错误处理
trap 'error "部署过程中发生错误"' ERR

# 执行主函数
main "$@"