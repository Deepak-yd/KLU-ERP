package com.nexus.backend.institution;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface InstitutionNodeRepository extends JpaRepository<InstitutionNode,Long>{
 List<InstitutionNode> findByTypeAndActiveTrue(InstitutionNode.Type type);
 boolean existsByTypeAndCodeIgnoreCase(InstitutionNode.Type type,String code);
 boolean existsByParentIdAndActiveTrue(Long parentId);
}
