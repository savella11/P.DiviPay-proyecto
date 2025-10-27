from datetime import datetime, timedelta
from app import db
import bcrypt
import secrets
import string

class Usuario(db.Model):
    __tablename__ = 'usuarios'
    
    id = db.Column(db.Integer, primary_key=True)
    primer_nombre = db.Column(db.String(50), nullable=False)
    segundo_nombre = db.Column(db.String(50))
    primer_apellido = db.Column(db.String(50), nullable=False)
    segundo_apellido = db.Column(db.String(50))
    tipo_documento = db.Column(db.String(50), nullable=False)  # CC, CE, Pasaporte, PEP
    numero_documento = db.Column(db.String(20), nullable=False, unique=True)
    correo = db.Column(db.String(100), nullable=False, unique=True)
    telefono = db.Column(db.String(15), nullable=False)
    contrasena_hash = db.Column(db.String(255), nullable=False)
    rol = db.Column(db.String(20), nullable=False, default='usuario')  # admin, usuario
    verificado = db.Column(db.Boolean, default=False)
    codigo_verificacion = db.Column(db.String(6))
    codigo_expiracion = db.Column(db.DateTime)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    activo = db.Column(db.Boolean, default=True)
    
    # Relaciones
    grupos_creados = db.relationship('Grupo', backref='creador', lazy=True, foreign_keys='Grupo.creador_id')
    gastos_pagados = db.relationship('Gasto', backref='pagado_por', lazy=True, foreign_keys='Gasto.pagado_por_id')
    
    def establecer_contraseña(self, contraseña):
        """Hashea y establece la contraseña del usuario"""
        self.contrasena_hash = bcrypt.hashpw(contraseña.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    def verificar_contraseña(self, contraseña):
        """Verifica si la contraseña es correcta"""
        return bcrypt.checkpw(contraseña.encode('utf-8'), self.contrasena_hash.encode('utf-8'))
    
    def generar_codigo_verificacion(self):
        """Genera un código de verificación de 6 dígitos"""
        self.codigo_verificacion = ''.join(secrets.choice(string.digits) for _ in range(6))
        self.codigo_expiracion = datetime.utcnow() + timedelta(hours=1)
        return self.codigo_verificacion
    
    def es_codigo_valido(self, codigo):
        """Verifica si el código de verificación es válido y no ha expirado"""
        return (self.codigo_verificacion == codigo and 
                self.codigo_expiracion and 
                datetime.utcnow() < self.codigo_expiracion)
    
    def to_dict(self):
        """Convierte el usuario a diccionario (sin datos sensibles)"""
        return {
            'id': self.id,
            'primer_nombre': self.primer_nombre,
            'segundo_nombre': self.segundo_nombre,
            'primer_apellido': self.primer_apellido,
            'segundo_apellido': self.segundo_apellido,
            'tipo_documento': self.tipo_documento,
            'numero_documento': self.numero_documento,
            'correo': self.correo,
            'telefono': self.telefono,
            'rol': self.rol,
            'verificado': self.verificado,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            'activo': self.activo
        }


class Grupo(db.Model):
    __tablename__ = 'grupos'
    
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    descripcion = db.Column(db.Text)
    creador_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    activo = db.Column(db.Boolean, default=True)
    
    # Relaciones
    gastos = db.relationship('Gasto', backref='grupo', lazy=True)
    miembros = db.relationship('Usuario', secondary='miembros_grupo', 
                              backref=db.backref('grupos', lazy='dynamic'))
    invitaciones = db.relationship('Invitacion', backref='grupo', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'nombre': self.nombre,
            'descripcion': self.descripcion,
            'creador_id': self.creador_id,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            'activo': self.activo,
            'total_miembros': len(self.miembros)
        }


# Tabla de asociación simple para miembros de grupos
miembros_grupo = db.Table('miembros_grupo',
    db.Column('usuario_id', db.Integer, db.ForeignKey('usuarios.id'), primary_key=True),
    db.Column('grupo_id', db.Integer, db.ForeignKey('grupos.id'), primary_key=True),
    db.Column('fecha_union', db.DateTime, default=datetime.utcnow)
)


class Gasto(db.Model):
    __tablename__ = 'gastos'
    
    id = db.Column(db.Integer, primary_key=True)
    descripcion = db.Column(db.String(200), nullable=False)
    monto = db.Column(db.Numeric(10, 2), nullable=False)
    categoria = db.Column(db.String(50))
    fecha_gasto = db.Column(db.Date)
    pagado_por_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    grupo_id = db.Column(db.Integer, db.ForeignKey('grupos.id'), nullable=False)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relaciones
    participantes = db.relationship('GastoParticipante', backref='gasto', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'descripcion': self.descripcion,
            'monto': float(self.monto),
            'fecha_gasto': self.fecha_gasto.isoformat() if self.fecha_gasto else None,
            'categoria': self.categoria,
            'pagado_por_id': self.pagado_por_id,
            'grupo_id': self.grupo_id,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            'participantes': [p.to_dict() for p in self.participantes]
        }


class GastoParticipante(db.Model):
    __tablename__ = 'gastos_participantes'
    
    id = db.Column(db.Integer, primary_key=True)
    gasto_id = db.Column(db.Integer, db.ForeignKey('gastos.id'), nullable=False)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    porcentaje = db.Column(db.Numeric(5, 2), nullable=False)  # Porcentaje del gasto (0-100)
    monto_asignado = db.Column(db.Numeric(10, 2), nullable=False)  # Monto calculado que debe pagar
    pagado = db.Column(db.Boolean, default=False)
    
    # Relación con usuario
    usuario = db.relationship('Usuario', backref='gastos_participante')
    
    @property
    def monto_debe(self):
        """Alias para monto_asignado para compatibilidad"""
        return self.monto_asignado
    
    def to_dict(self):
        return {
            'id': self.id,
            'gasto_id': self.gasto_id,
            'usuario_id': self.usuario_id,
            'porcentaje': float(self.porcentaje),
            'monto_asignado': float(self.monto_asignado),
            'monto_debe': float(self.monto_asignado),  # Alias para compatibilidad
            'pagado': self.pagado,
            'usuario': self.usuario.to_dict() if self.usuario else None
        }


class Invitacion(db.Model):
    __tablename__ = 'invitaciones'
    
    id = db.Column(db.Integer, primary_key=True)
    correo = db.Column(db.String(100), nullable=False)
    grupo_id = db.Column(db.Integer, db.ForeignKey('grupos.id'), nullable=False)
    invitado_por_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    codigo = db.Column(db.String(50), nullable=False, unique=True)
    usado = db.Column(db.Boolean, default=False)
    fecha_creacion = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_expiracion = db.Column(db.DateTime)
    
    # Relación con el usuario que envía la invitación
    invitado_por = db.relationship('Usuario', backref='invitaciones_enviadas')
    
    def __init__(self, **kwargs):
        super(Invitacion, self).__init__(**kwargs)
        if not self.codigo:
            self.codigo = self.generar_codigo_invitacion()
        if not self.fecha_expiracion:
            self.fecha_expiracion = datetime.utcnow() + timedelta(days=7)
    
    def generar_codigo_invitacion(self):
        """Genera un código único de invitación de 8 caracteres"""
        return ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
    
    def es_valida(self):
        """Verifica si la invitación sigue siendo válida"""
        return not self.usado and datetime.utcnow() < self.fecha_expiracion
    
    def to_dict(self):
        return {
            'id': self.id,
            'correo': self.correo,
            'grupo_id': self.grupo_id,
            'invitado_por_id': self.invitado_por_id,
            'codigo': self.codigo,
            'usado': self.usado,
            'fecha_creacion': self.fecha_creacion.isoformat() if self.fecha_creacion else None,
            'fecha_expiracion': self.fecha_expiracion.isoformat() if self.fecha_expiracion else None
        }


class Pago(db.Model):
    __tablename__ = 'pagos'
    
    id = db.Column(db.Integer, primary_key=True)
    participante_id = db.Column(db.Integer, db.ForeignKey('gastos_participantes.id'), nullable=False)
    monto = db.Column(db.Numeric(10, 2), nullable=False)
    numero_referencia = db.Column(db.String(50))
    estado = db.Column(db.String(20), default='pendiente')  # pendiente, confirmado, rechazado
    fecha_pago = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_confirmacion = db.Column(db.DateTime, nullable=True)
    notas = db.Column(db.Text)
    
    # Relación con el participante del gasto
    gasto_participante = db.relationship('GastoParticipante', backref='pagos')
    
    def to_dict(self):
        return {
            'id': self.id,
            'participante_id': self.participante_id,
            'monto': float(self.monto),
            'numero_referencia': self.numero_referencia,
            'estado': self.estado,
            'fecha_pago': self.fecha_pago.isoformat() if self.fecha_pago else None,
            'fecha_confirmacion': self.fecha_confirmacion.isoformat() if self.fecha_confirmacion else None,
            'notas': self.notas
        }