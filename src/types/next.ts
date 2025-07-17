import { Metadata } from 'next';

export type PageParams<T extends Record<string, unknown> = Record<string, unknown>> = {
  params: T;
  searchParams?: { [key: string]: string | string[] | undefined };
};

export type FilePageParams = PageParams<{
  fileid: string;
}>;

export type GenerateMetadata = (props: PageParams) => Metadata | Promise<Metadata>;
