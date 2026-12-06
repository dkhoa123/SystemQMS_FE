import { Building2 } from 'lucide-react';
import type { KioskService } from '../../types/kiosk';
import styles from './ServiceCard.module.css';

interface Props {
    service: KioskService;
    loading?: boolean;
    onClick: (service: KioskService) => void;
}

export default function ServiceCard({ service, loading, onClick }: Props) {
    const { isOpen } = service;
    return (
        <button
            className={`${styles.card} ${!isOpen ? styles.closed : ''}`}
            disabled={!isOpen || loading}
            onClick={() => onClick(service)}
        >
            <div className={styles.image}>
                {service.image ? <img src={service.image} alt="" /> : <Building2 size={40} />}
                <span className={styles.badge}>
                    {isOpen ? `STT hiện tại: ${service.currentTicket ?? '-'}` : 'Quầy tạm đóng'}
                </span>
            </div>
            <div className={styles.name}>{service.name}</div>
        </button>
    );
}