# UniVault – Secure University Document Management System

**Developed by:** Ahmed Abdullahi Shire  
**Project:** Cybersecurity Elevate Lab

UniVault is a secure university document management platform designed to digitize the process of requesting, reviewing, issuing, storing, and verifying official university documents.

The platform helps students access university documents without unnecessary physical visits while providing university staff with a centralized system for managing document requests.

## 🌐 Project Links

- **Live Application:** https://univault.axmada.me/
- **Frontend Repository:** https://github.com/Amad55a/UniVault
- **Backend Repository:** https://github.com/Amad55a/univault-backend

## ✨ Key Features

- Student registration and login
- Secure authentication and role-based access control
- University document request submission
- Document request tracking
- Staff document review and approval
- Official document issuance
- Secure document storage and retrieval
- Certificate verification using unique verification IDs and QR codes
- Administrative user and role management
- Audit logging and security controls
- Multi-factor authentication (MFA)

## 🛡️ Cybersecurity Features

UniVault incorporates security controls intended to protect documents, user accounts, and sensitive information.

- **AES-256-GCM:** Authenticated encryption for document confidentiality and integrity.
- **SHA-256:** Document integrity hashing.
- **ClamAV:** Malware scanning before document encryption and storage.
- **Role-Based Access Control (RBAC):** Restricts access according to user roles.
- **Multi-Factor Authentication:** Supports an additional authentication factor through an authenticator application.
- **CSRF Protection:** Helps protect against cross-site request forgery.
- **Secure Sessions:** Uses secure session-cookie and HTTPS protections.
- **Input and File Validation:** Validates submitted information and uploaded documents.
- **Rate Limiting:** Helps reduce automated abuse and repeated requests.
- **Audit Logging:** Records relevant security and document-management activities.
- **Private Object Storage:** Keeps uploaded documents in private Cloudflare R2 storage.

## 🧰 Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, Flask |
| API | REST API |
| Database | PostgreSQL (Neon) |
| Object Storage | Cloudflare R2 |
| Malware Scanning | ClamAV |
| Encryption | AES-256-GCM |
| Integrity Hashing | SHA-256 |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Version Control | Git and GitHub |

## 👥 User Roles

### Student
- Register and sign in.
- Submit document requests.
- Track request status.
- Access eligible issued documents.

### Staff
- Review student requests.
- Approve or reject requests.
- Request additional information.
- Issue authorized university documents.

### Administrator
- Manage users and roles.
- Configure platform settings.
- Manage permissions.
- Monitor relevant audit and security activities.

## 🔐 Document Security Workflow

1. The system checks the user's authorization.
2. Uploaded files undergo file-type, size, and validation checks.
3. ClamAV scans files for malware before encryption.
4. SHA-256 generates a document integrity digest.
5. Accepted documents are encrypted using AES-256-GCM.
6. Encrypted files are stored in private Cloudflare R2 storage.
7. Relevant metadata and audit information are recorded.

Encryption keys must remain protected on the backend and must never be exposed in frontend code or public repositories.

## 🚀 Deployment

The application is deployed using:

- **Vercel:** Frontend hosting.
- **Render:** Backend hosting.
- **Neon:** PostgreSQL database.
- **Cloudflare R2:** Private document storage.

## ⚙️ Local Development

### Frontend

```bash
git clone https://github.com/Amad55a/UniVault.git
cd UniVault
npm install
npm run dev
```

### Backend

```bash
git clone https://github.com/Amad55a/univault-backend.git
cd univault-backend

python -m venv venv
```

Activate the virtual environment, then install the dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables before starting the backend.

> The exact environment variable names and startup commands should follow the project's current configuration.

## 🔧 Production Security Considerations

- Keep database credentials, API secrets, and encryption keys in protected backend environment variables.
- Never commit `.env` files or credentials to GitHub.
- Keep document storage private.
- Configure backups for database records and encrypted documents.
- Protect encryption keys and establish a rotation and recovery plan.
- Ensure malware scanning is available in the deployed environment.
- Use HTTPS and secure session settings.
- Verify authentication and authorization behavior before production use.

## 🔮 Future Improvements

- AI-assisted document preparation using approved university templates.
- Improved authentication and account recovery.
- Additional security monitoring.
- Expanded document verification capabilities.

AI-generated documents should require staff review and approval. AI must not independently certify or issue official university documents.

## 👨‍💻 Author

**Ahmed Abdullahi Shire**

Developed as a Cybersecurity Elevate Lab project.

## 📄 License

Add an appropriate license if this project is intended for public reuse. Otherwise, all rights remain with the project owner.
