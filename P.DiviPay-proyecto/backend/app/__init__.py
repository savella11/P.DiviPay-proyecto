from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_mail import Mail
from dotenv import load_dotenv
import os

# Cargar variables de entorno
load_dotenv()

# Inicializar extensiones
db = SQLAlchemy()
jwt = JWTManager()
mail = Mail()

def crear_app():
    app = Flask(__name__)
    
    # Configuración de la aplicación
    app.config['SECRET_KEY'] = 'divipay-secret-key-2025-desarrollo'
    app.config['JWT_SECRET_KEY'] = 'divipay-jwt-secret-key-2025'
    
    # Configuración MySQL
    mysql_user = os.getenv('MYSQL_USER', 'divipay_user')
    mysql_password = os.getenv('MYSQL_PASSWORD', 'divipay_password_123')
    mysql_host = os.getenv('MYSQL_HOST', 'localhost')
    mysql_port = os.getenv('MYSQL_PORT', '3306')
    mysql_database = os.getenv('MYSQL_DATABASE', 'divipay')
    
    app.config['SQLALCHEMY_DATABASE_URI'] = f'mysql+pymysql://{mysql_user}:{mysql_password}@{mysql_host}:{mysql_port}/{mysql_database}'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Configuración de correo
    app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
    app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', 587))
    app.config['MAIL_USE_TLS'] = os.getenv('MAIL_USE_TLS', 'True').lower() == 'true'
    app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
    app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')
    app.config['MAIL_DEFAULT_SENDER'] = os.getenv('MAIL_USERNAME')
    
    # Inicializar extensiones con la app
    db.init_app(app)
    jwt.init_app(app)
    mail.init_app(app)
    
    # Configurar CORS
    CORS(app, 
         origins=['http://localhost:5173', 'http://localhost:5174'],
         methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
         allow_headers=['Content-Type', 'Authorization'],
         supports_credentials=True)
    
    # Importar modelos
    from .modelos import Usuario, Grupo, Gasto, GastoParticipante, Invitacion, Pago
    
    # Registrar blueprints
    from .rutas.autenticacion import auth_bp
    from .rutas.grupos import grupos_bp
    from .rutas.gastos import gastos_bp
    from .rutas.pagos import pagos_bp
    from .rutas.admin import admin_bp
    from .rutas.usuarios import usuarios_bp
    from .rutas.dashboard import dashboard_bp
    from .rutas.notificaciones import notificaciones_bp
    from .rutas.reportes import reportes_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(grupos_bp, url_prefix='/api/grupos')
    app.register_blueprint(gastos_bp, url_prefix='/api/gastos')
    app.register_blueprint(pagos_bp, url_prefix='/api/pagos')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(usuarios_bp, url_prefix='/api/usuarios')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    app.register_blueprint(notificaciones_bp, url_prefix='/api/notificaciones')
    app.register_blueprint(reportes_bp, url_prefix='/api/reportes')
    
    return app