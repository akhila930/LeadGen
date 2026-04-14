
import { Layout } from '@/components/layout/Layout';
import { CustomerList } from '@/components/customers/CustomerList';

export default function Customers() {
  console.log("[Customers Page] Component rendered");
  return (
    <Layout>
      <CustomerList />
    </Layout>
  );
}
