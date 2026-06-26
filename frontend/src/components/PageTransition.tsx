import { motion } from "framer-motion";

interface Props {
    children: React.ReactNode;
}

export function PageTransition({ children }: Props) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
            {children}
        </motion.div>
    );
}
